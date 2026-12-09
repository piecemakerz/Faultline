import { newUuid } from '../shared/crypto-utils.js';
import { WORKSPACE_LIMITS } from '../shared/limits.js';
import type {
  DriverNodeValue,
  DriverPathValue,
  DriverRelationshipValue,
  RelateDriver,
} from '../shared/relate-driver.js';
import type {
  Change,
  Candidate,
  DependencyRecord,
  ChangeDetail,
  Evidence,
  EvidenceDetail,
  Impact,
  ImpactPath,
  ImpactResult,
  ImpactTrace,
  Item,
  ReadOnlyCypherResult,
  RelateQueryTelemetry,
  Review,
  ReviewEvent,
  ReviewWrite,
  SourceVersion,
  UpstreamDependency,
  UpstreamResult,
  Workspace,
} from '../shared/types.js';
import {
  dependencies,
  digest,
  evidences,
  items,
  proposal,
  sources,
  validateEvidence,
} from './sample.js';
import { AppError } from './errors.js';
import { readChanges } from './changes.js';
import { newerSourceVersion } from '../shared/source-freshness.js';

export const MAX_DEPTH = 8;
export const MAX_PATHS = 500;
// Bound values are application constants, not user-supplied Cypher fragments.
export const IMPACT_QUERY = `MATCH p=(i:Item)-[:DEPENDS_ON*1..${MAX_DEPTH} {status:'confirmed'}]->(a:Item {id:$id})
WHERE i.id <> $id
AND all(n IN nodes(p) WHERE single(m IN nodes(p) WHERE m.id = n.id))
RETURN p LIMIT ${MAX_PATHS + 1}`;
export const WHAT_IF_IMPACT_QUERY = `MATCH p=(i:Item)-[:DEPENDS_ON*1..${MAX_DEPTH}]->(a:Item {id:$id})
WHERE i.id <> $id AND all(r IN relationships(p) WHERE r.status IN ['confirmed', 'proposed'])
AND all(n IN nodes(p) WHERE single(m IN nodes(p) WHERE m.id = n.id))
RETURN p LIMIT ${MAX_PATHS + 1}`;
export const UPSTREAM_QUERY = `MATCH p=(a:Item {id:$id})-[:DEPENDS_ON*1..${MAX_DEPTH} {status:'confirmed'}]->(u:Item)
WHERE u.id <> $id
AND all(n IN nodes(p) WHERE single(m IN nodes(p) WHERE m.id = n.id))
RETURN p LIMIT ${MAX_PATHS + 1}`;

const props = <T>(value: unknown): T => (value as DriverNodeValue).properties as T;
const roundMs = (value: number) => Math.round(value * 1000) / 1000;

export class RippleStoreCore {
  readonly path: string;
  readonly readOnly: boolean;

  constructor(readonly driver: RelateDriver) {
    this.path = driver.path;
    this.readOnly = driver.readOnly;
  }

  storageMode() {
    return this.driver.storageMode();
  }

  engineName() {
    return this.driver.engineName;
  }

  engineVersion() {
    return this.driver.engineVersion;
  }

  query(cypher: string, params: Record<string, unknown> = {}) {
    return this.driver.query(cypher, params);
  }

  queryReadOnly(
    cypher: string,
    params: Record<string, unknown> = {},
    maxRows = 50,
  ): ReadOnlyCypherResult {
    return this.driver.queryReadOnly(cypher, params, maxRows);
  }

  transaction<T>(work: () => T): T {
    this.driver.begin();
    try {
      const value = work();
      this.driver.commit();
      return value;
    } catch (error) {
      try {
        this.driver.rollback();
      } catch {
        /* preserve the original failure */
      }
      throw error;
    }
  }

  checkpoint() {
    this.driver.checkpoint();
  }

  seed() {
    const meta = this.query('MATCH (m:RippleMeta) RETURN m').rows;
    if (meta.length) {
      const version = props<{ version: number }>(meta[0].m).version;
      if (version !== 1 && version !== 2) throw new Error('Unsupported Ripple schema version');
      if (version === 1)
        this.transaction(() => {
          this.query(
            'CREATE CONSTRAINT mutation_id IF NOT EXISTS FOR (n:Mutation) REQUIRE n.id IS UNIQUE',
          );
          this.query('MATCH (m:RippleMeta) SET m.version=2');
        });
      return;
    }
    if (this.query('MATCH (n) RETURN n LIMIT 1').rows.length)
      throw new Error('Refusing to seed a non-empty database without Ripple metadata');
    this.transaction(() => {
      for (const label of [
        'Item',
        'SourceVersion',
        'Evidence',
        'Change',
        'Review',
        'ReviewEvent',
        'Proposal',
        'Person',
        'Mutation',
      ]) {
        this.query(
          `CREATE CONSTRAINT ${label.toLowerCase()}_id IF NOT EXISTS FOR (n:${label}) REQUIRE n.id IS UNIQUE`,
        );
      }
      for (const s of sources) this.query('CREATE (s:SourceVersion $props)', { props: { ...s } });
      for (const e of evidences) {
        validateEvidence(
          e,
          sources.find((s) => s.id === e.sourceId)!,
        );
        this.query(
          'MATCH (s:SourceVersion {id:$sourceId}) CREATE (e:Evidence $props)-[:FROM_SOURCE]->(s)',
          { sourceId: e.sourceId, props: { ...e } },
        );
      }
      for (const item of items) {
        this.query('CREATE (i:Item $props)', { props: { ...item } });
        this.query('MERGE (p:Person {id:$owner}) SET p.name=$owner', { owner: item.owner });
        this.query('MATCH (i:Item {id:$id}), (p:Person {id:$owner}) CREATE (i)-[:OWNED_BY]->(p)', {
          id: item.id,
          owner: item.owner,
        });
      }
      for (const d of dependencies)
        this.query(
          'MATCH (a:Item {id:$from}), (b:Item {id:$to}) CREATE (a)-[:DEPENDS_ON $props]->(b)',
          { from: d.from, to: d.to, props: { ...d } },
        );
      const itemEvidence = ['E-A1', 'E-D1-A1', 'E-D2-A1', 'E-T1-D1', 'E-T2-D2', 'E-T3'];
      items.forEach((item, i) =>
        this.query(
          'MATCH (i:Item {id:$id}), (e:Evidence {id:$evidenceId}) CREATE (i)-[:EVIDENCED_BY {revision:1}]->(e)',
          { id: item.id, evidenceId: itemEvidence[i] },
        ),
      );
      this.query('CREATE (:Proposal $props)', { props: { ...proposal } });
      this.query('CREATE (:RippleMeta {version:2, sample:true})');
    });
    this.checkpoint();
  }

  getItem(id: string): Item {
    const row = this.query('MATCH (i:Item {id:$id}) RETURN i', { id }).rows[0];
    if (!row) throw new AppError(404, 'ITEM_NOT_FOUND', 'This item no longer exists.');
    return props<Item>(row.i);
  }

  getEvidence(id: string): EvidenceDetail {
    const row = this.query(
      'MATCH (e:Evidence {id:$id})-[:FROM_SOURCE]->(s:SourceVersion) RETURN e,s',
      { id },
    ).rows[0];
    if (!row) throw new AppError(422, 'EVIDENCE_MISSING', 'The original evidence is unavailable.');
    const e = props<Evidence>(row.e),
      source = props<SourceVersion>(row.s);
    try {
      validateEvidence(e, source);
    } catch {
      throw new AppError(
        422,
        'EVIDENCE_INVALID',
        'The evidence does not match its original source.',
      );
    }
    const versions = this.query(
      `MATCH (s:SourceVersion {documentId:$id}) RETURN s LIMIT ${WORKSPACE_LIMITS.sources + 1}`,
      { id: source.documentId },
    ).rows.map((r) => props<SourceVersion>(r.s));
    const newerSource = newerSourceVersion(source, versions);
    return { ...e, source, ...(newerSource ? { newerSource } : {}) };
  }

  workspace(): Workspace {
    return {
      items: this.query('MATCH (i:Item) RETURN i ORDER BY i.id').rows.map((r) => props<Item>(r.i)),
      sources: this.query('MATCH (s:SourceVersion) RETURN s ORDER BY s.id').rows.map((r) =>
        props<SourceVersion>(r.s),
      ),
      proposals: this.query('MATCH (p:Proposal) RETURN p').rows.map((r) =>
        props<Workspace['proposals'][number]>(r.p),
      ),
      changePage: readChanges(this),
      candidates: this.query(
        `MATCH ()-[r:DEPENDS_ON]->() WHERE r.fromRevision IS NOT NULL AND r.supersedes IS NULL RETURN r ORDER BY r.id LIMIT ${WORKSPACE_LIMITS.dependencies}`,
      ).rows.map((r) => props<Candidate>(r.r)),
      dependencies: this.query(
        `MATCH (a:Item)-[r:DEPENDS_ON]->(b:Item) RETURN r, a.id AS from, b.id AS to ORDER BY r.id LIMIT ${WORKSPACE_LIMITS.dependencies}`,
      ).rows.map((r) => ({
        ...props<DependencyRecord>(r.r),
        from: r.from as string,
        to: r.to as string,
        revision: props<DependencyRecord>(r.r).revision ?? 1,
      })),
      database: {
        engine: this.engineName(),
        version: this.engineVersion(),
        path: this.path,
        storage: this.storageMode(),
      },
      synthetic: !this.query(
        "MATCH (m:Mutation) WHERE m.operation IS NULL OR m.operation <> 'review' RETURN m.id LIMIT 1",
      ).rows.length,
    };
  }

  private buildTelemetry(
    cypher: string,
    targetId: string,
    queryResult: ReturnType<RippleStoreCore['query']>,
  ): RelateQueryTelemetry {
    const summary = queryResult.consume();
    const graph = queryResult.graph();
    return {
      engine: this.engineName(),
      version: this.engineVersion(),
      cypher,
      targetId,
      elapsedMs: roundMs(summary.elapsedMs),
      parseMs: roundMs(summary.parseMs),
      planMs: roundMs(summary.planMs),
      executeMs: roundMs(summary.executeMs),
      graphNodes: graph.nodes.length,
      graphRelationships: graph.relationships.length,
      rowsReturned: queryResult.rows.length,
    };
  }

  private hydratePath(
    raw: DriverPathValue,
    evidenceCache: Map<string, EvidenceDetail | null>,
  ): { path: ImpactPath; nodes: Item[]; relCount: number } {
    const nodes = raw.filter((n) => n.kind === 'node').map((n) => props<Item>(n));
    const rels = raw.filter((n) => n.kind === 'relationship') as DriverRelationshipValue[];
    const path: ImpactPath = {
      nodes,
      edges: rels.map((r, index) => {
        const d = r.properties as unknown as ImpactPath['edges'][number];
        if (!evidenceCache.has(d.evidenceId)) {
          try {
            evidenceCache.set(d.evidenceId, this.getEvidence(d.evidenceId));
          } catch (error) {
            if (!(error instanceof AppError)) throw error;
            evidenceCache.set(d.evidenceId, null);
          }
        }
        return {
          id: d.id,
          from: nodes[index].id,
          to: nodes[index + 1].id,
          status: d.status,
          evidenceId: d.evidenceId,
          evidence: evidenceCache.get(d.evidenceId) ?? null,
        };
      }),
    };
    return { path, nodes, relCount: rels.length };
  }

  private runImpactTraversal(id: string, includeProposed: boolean): ImpactTrace {
    const target = this.getItem(id);
    const cypher = includeProposed ? WHAT_IF_IMPACT_QUERY : IMPACT_QUERY;
    const queryResult = this.query(cypher, { id });
    const rows = queryResult.rows;
    const telemetry = this.buildTelemetry(cypher, id, queryResult);
    const grouped = new Map<string, Impact>();
    const evidenceCache = new Map<string, EvidenceDetail | null>();
    let depthBoundary = false;
    for (const row of rows.slice(0, MAX_PATHS)) {
      const { path, nodes, relCount } = this.hydratePath(row.p as DriverPathValue, evidenceCache);
      depthBoundary ||= relCount === MAX_DEPTH;
      const existing = grouped.get(nodes[0].id);
      if (existing) {
        existing.paths.push(path);
        existing.depth = Math.min(existing.depth, relCount);
        existing.evidenceComplete &&= path.edges.every((e) => !!e.evidence);
      } else
        grouped.set(nodes[0].id, {
          item: nodes[0],
          depth: relCount,
          paths: [path],
          evidenceComplete: path.edges.every((e) => !!e.evidence),
        });
    }
    const pathProposed = (path: ImpactPath) => path.edges.some((e) => e.status === 'proposed');
    const impactProposedOnly = (impact: Impact) =>
      impact.paths.length > 0 && impact.paths.every(pathProposed);
    const impacts = [...grouped.values()].sort(
      (a, b) =>
        Number(impactProposedOnly(a)) - Number(impactProposedOnly(b)) ||
        a.depth - b.depth ||
        a.item.id.localeCompare(b.item.id),
    );
    for (const i of impacts)
      i.paths.sort(
        (a, b) =>
          Number(pathProposed(a)) - Number(pathProposed(b)) ||
          a.edges.length - b.edges.length ||
          a.edges
            .map((e) => e.id)
            .join()
            .localeCompare(b.edges.map((e) => e.id).join()),
      );
    const limited = rows.length > MAX_PATHS || depthBoundary;
    const result: ImpactResult = {
      target,
      impacts,
      excluded: this.workspaceItems().filter((i) => i.id !== id && !grouped.has(i.id)),
      limited,
      maxDepth: MAX_DEPTH,
      maxPaths: MAX_PATHS,
      warnings: [
        ...(limited
          ? ['Results may be incomplete: the traversal reached its depth or path limit.']
          : []),
        ...(impacts.some((i) => !i.evidenceComplete)
          ? [
              'Some paths have missing or invalid evidence. Repair the evidence before applying this change.',
            ]
          : []),
      ],
      ...(includeProposed ? { includesProposed: true } : {}),
    };
    return { result, telemetry };
  }

  traceImpact(id: string): ImpactTrace {
    return this.runImpactTraversal(id, false);
  }

  impact(id: string): ImpactResult {
    return this.traceImpact(id).result;
  }

  traceWhatIfImpact(id: string): ImpactTrace {
    return this.runImpactTraversal(id, true);
  }

  whatIfImpact(id: string): ImpactResult {
    return this.traceWhatIfImpact(id).result;
  }

  upstream(id: string): UpstreamResult {
    const item = this.getItem(id);
    const queryResult = this.query(UPSTREAM_QUERY, { id });
    const rows = queryResult.rows;
    const telemetry = this.buildTelemetry(UPSTREAM_QUERY, id, queryResult);
    const grouped = new Map<string, UpstreamDependency>();
    const evidenceCache = new Map<string, EvidenceDetail | null>();
    let depthBoundary = false;
    for (const row of rows.slice(0, MAX_PATHS)) {
      const { path, nodes, relCount } = this.hydratePath(row.p as DriverPathValue, evidenceCache);
      depthBoundary ||= relCount === MAX_DEPTH;
      const upstreamItem = nodes[nodes.length - 1];
      const existing = grouped.get(upstreamItem.id);
      if (existing) {
        existing.paths.push(path);
        existing.depth = Math.min(existing.depth, relCount);
        existing.evidenceComplete &&= path.edges.every((e) => !!e.evidence);
      } else
        grouped.set(upstreamItem.id, {
          item: upstreamItem,
          depth: relCount,
          paths: [path],
          evidenceComplete: path.edges.every((e) => !!e.evidence),
        });
    }
    const dependencies = [...grouped.values()].sort(
      (a, b) => a.depth - b.depth || a.item.id.localeCompare(b.item.id),
    );
    for (const dep of dependencies)
      dep.paths.sort(
        (a, b) =>
          a.edges.length - b.edges.length ||
          a.edges
            .map((e) => e.id)
            .join()
            .localeCompare(b.edges.map((e) => e.id).join()),
      );
    const limited = rows.length > MAX_PATHS || depthBoundary;
    return {
      item,
      dependencies,
      limited,
      maxDepth: MAX_DEPTH,
      maxPaths: MAX_PATHS,
      warnings: [
        ...(limited
          ? ['Results may be incomplete: the traversal reached its depth or path limit.']
          : []),
        ...(dependencies.some((d) => !d.evidenceComplete)
          ? ['Some upstream paths have missing or invalid evidence.']
          : []),
      ],
      telemetry,
    };
  }

  private workspaceItems() {
    return this.query('MATCH (i:Item) RETURN i ORDER BY i.id').rows.map((r) => props<Item>(r.i));
  }

  private decodeChange(value: unknown): Change {
    const c = props<Omit<Change, 'snapshot'> & { snapshot: string }>(value);
    return { ...c, snapshot: JSON.parse(c.snapshot) as ImpactResult };
  }

  getChange(id: string): ChangeDetail {
    const row = this.query('MATCH (c:Change {id:$id}) RETURN c', { id }).rows[0];
    if (!row) throw new AppError(404, 'CHANGE_NOT_FOUND', 'This change no longer exists.');
    const reviews = this.query(
      'MATCH (r:Review)-[:FOR_CHANGE]->(c:Change {id:$id}) RETURN r ORDER BY r.itemId',
      { id },
    ).rows.map((r) => {
      const review = props<Review>(r.r);
      const history = this.query(
        'MATCH (h:ReviewEvent)-[:FOR_REVIEW]->(r:Review {id:$id}) RETURN h ORDER BY h.createdAt DESC',
        { id: review.id },
      ).rows.map((h) => props<ReviewEvent>(h.h));
      // Legacy stores have no revision property. Each immutable event is one saved revision.
      return { ...review, revision: review.revision ?? history.length, history };
    });
    return { change: this.decodeChange(row.c), reviews };
  }

  applyChange(input: {
    requestId: string;
    itemId: string;
    expectedRevision: number;
    after: string;
    evidenceId: string;
  }): ChangeDetail {
    const fingerprint = digest(JSON.stringify(input));
    return this.transaction(() => {
      const previous = this.query('MATCH (c:Change {requestId:$requestId}) RETURN c', {
        requestId: input.requestId,
      }).rows[0];
      if (previous) {
        const saved = props<{ id: string; fingerprint: string }>(previous.c);
        if (saved.fingerprint !== fingerprint)
          throw new AppError(
            409,
            'REQUEST_REUSED',
            'This request was already used for a different change.',
          );
        return this.getChange(saved.id);
      }
      const item = this.getItem(input.itemId);
      if (item.revision !== input.expectedRevision)
        throw new AppError(
          409,
          'REVISION_CONFLICT',
          'This item changed since your preview. Reload the latest version before applying.',
        );
      if (item.body === input.after)
        throw new AppError(409, 'NO_CHANGE', 'This update is already reflected in the item.');
      this.getEvidence(input.evidenceId);
      const snapshot = this.impact(item.id);
      if (snapshot.limited || snapshot.impacts.some((i) => !i.evidenceComplete))
        throw new AppError(
          422,
          'INCOMPLETE_IMPACT',
          'This impact preview is incomplete. Resolve the warning before applying the change.',
        );
      const id = newUuid(),
        createdAt = new Date().toISOString();
      const change = {
        id,
        requestId: input.requestId,
        fingerprint,
        itemId: item.id,
        before: item.body,
        after: input.after,
        beforeRevision: item.revision,
        afterRevision: item.revision + 1,
        evidenceId: input.evidenceId,
        createdAt,
        snapshot: JSON.stringify(snapshot),
      };
      this.query(
        'MATCH (i:Item {id:$itemId}), (e:Evidence {id:$evidenceId}) CREATE (c:Change $props)-[:CHANGES]->(i) CREATE (c)-[:EVIDENCED_BY]->(e)',
        { itemId: item.id, evidenceId: input.evidenceId, props: change },
      );
      for (const impact of snapshot.impacts) {
        const review = {
          id: `${id}:${impact.item.id}`,
          changeId: id,
          itemId: impact.item.id,
          status: 'pending',
          revision: 0,
          reason: '',
          updatedAt: createdAt,
          snapshot: JSON.stringify(impact.paths),
        };
        this.query(
          'MATCH (c:Change {id:$changeId}), (i:Item {id:$itemId}) CREATE (r:Review $props)-[:FOR_CHANGE]->(c) CREATE (r)-[:FOR_ITEM]->(i)',
          { changeId: id, itemId: impact.item.id, props: review },
        );
      }
      this.query(
        'MATCH (i:Item {id:$id}), (e:Evidence {id:$evidenceId}) SET i.body=$body, i.revision=$revision CREATE (i)-[:EVIDENCED_BY {revision:$revision}]->(e)',
        {
          id: item.id,
          body: input.after,
          revision: item.revision + 1,
          evidenceId: input.evidenceId,
        },
      );
      return this.getChange(id);
    });
  }

  saveReview(changeId: string, itemId: string, input: ReviewWrite): ChangeDetail {
    return this.transaction(() => {
      const fingerprint = digest(JSON.stringify({ operation: 'review', changeId, itemId, input }));
      const previous = this.query('MATCH (m:Mutation {id:$id}) RETURN m LIMIT 1', {
        id: input.requestId,
      }).rows[0];
      if (previous) {
        if (props<{ fingerprint: string }>(previous.m).fingerprint !== fingerprint)
          throw new AppError(
            409,
            'REQUEST_REUSED',
            'This request was already used with different input.',
          );
        // Return the latest state without replaying the write, even after another decision.
        return this.getChange(changeId);
      }
      const detail = this.getChange(changeId);
      const review = detail.reviews.find((r) => r.itemId === itemId);
      if (!review)
        throw new AppError(404, 'REVIEW_NOT_FOUND', 'This item is not in the change review.');
      if (review.revision !== input.expectedRevision)
        throw new AppError(
          409,
          'REVIEW_CONFLICT',
          'This decision changed in another window. Compare the latest decision before saving again.',
        );
      const createdAt = new Date().toISOString();
      const { status, reason } = input;
      if (review.status !== status || review.reason !== reason) {
        this.query(
          'MATCH (r:Review {id:$id}) SET r.status=$status, r.reason=$reason, r.updatedAt=$time, r.revision=$revision CREATE (h:ReviewEvent $event)-[:FOR_REVIEW]->(r)',
          {
            id: review.id,
            status,
            reason,
            time: createdAt,
            revision: review.revision + 1,
            event: { id: newUuid(), status, reason, createdAt },
          },
        );
      }
      this.query('CREATE (:Mutation $props)', {
        props: {
          id: input.requestId,
          operation: 'review',
          fingerprint,
          result: JSON.stringify({ changeId }),
        },
      });
      return this.getChange(changeId);
    });
  }
}
