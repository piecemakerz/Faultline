import { newUuid } from '../shared/crypto-utils.js';
import { WORKSPACE_LIMITS } from '../shared/limits.js';
import type { DriverNodeValue } from '../shared/relate-driver.js';
import type {
  BlastRadiusEntry,
  CuratedCaseId,
  Item,
  ItemKind,
  LoadedCaseResponse,
  Proposal,
  SourceVersion,
  StaleDependency,
  WorkspaceInsights,
} from '../shared/types.js';
import { newerSourceVersion } from '../shared/source-freshness.js';
import { AppError } from './errors.js';
import type { Ingestion } from './ingestion.js';
import { MAX_DEPTH, type RippleStoreCore } from './store-core.js';

export interface CuratedFixtureData {
  sources: Array<{ key: string; title: string; text: string }>;
  items: Array<{
    key: string;
    kind: ItemKind;
    title: string;
    body: string;
    owner?: string;
    evidence: { source: string; quote: string };
  }>;
  relations: Array<{
    from: string;
    to: string;
    status: 'confirmed' | 'proposed' | 'rejected';
    evidence: { source: string; quote: string };
  }>;
  proposal: {
    target: string;
    after: string;
    evidence: { source: string; quote: string };
  };
  review: {
    item: string;
    status: 'keep' | 'revise' | 'defer';
    reason: string;
  };
}

const props = <T>(value: unknown): T => (value as DriverNodeValue).properties as T;
const roundMs = (value: number) => Math.round(value * 1000) / 1000;

export function readInsights(store: RippleStoreCore): WorkspaceInsights {
  const started = performance.now();
  const items = store
    .query(`MATCH (i:Item) RETURN i ORDER BY i.id LIMIT ${WORKSPACE_LIMITS.items + 1}`)
    .rows.map((r) => props<Item>(r.i));
  const proposals = store
    .query(`MATCH (p:Proposal) RETURN p LIMIT ${WORKSPACE_LIMITS.proposals + 1}`)
    .rows.map((r) => props<Proposal>(r.p));
  const proposalByItem = new Map<string, Proposal>();
  for (const proposal of proposals) {
    if (!proposalByItem.has(proposal.itemId)) proposalByItem.set(proposal.itemId, proposal);
  }

  // Single bounded Relate query for confirmed dependency topology avoids O(N) repeated path scans on 80+ node graphs.
  const confirmedLinks = store.query(
    `MATCH (a:Item)-[r:DEPENDS_ON]->(b:Item)
WHERE r.status = 'confirmed'
RETURN a.id AS fromId, b.id AS toId
ORDER BY r.id LIMIT ${WORKSPACE_LIMITS.dependencies}`,
  ).rows;
  const downstreamAdj = new Map<string, string[]>();
  const upstreamAdj = new Map<string, string[]>();
  for (const row of confirmedLinks) {
    const fromId = String(row.fromId);
    const toId = String(row.toId);
    if (fromId === toId) continue;
    const downList = downstreamAdj.get(toId);
    if (downList) downList.push(fromId);
    else downstreamAdj.set(toId, [fromId]);
    const upList = upstreamAdj.get(fromId);
    if (upList) upList.push(toId);
    else upstreamAdj.set(fromId, [toId]);
  }

  const bfsDepths = (startId: string, adj: Map<string, string[]>) => {
    const visited = new Map<string, number>([[startId, 0]]);
    const queue: Array<[string, number]> = [[startId, 0]];
    let head = 0;
    let depthBoundary = false;
    while (head < queue.length) {
      const [current, depth] = queue[head++];
      if (depth >= MAX_DEPTH) continue;
      const neighbors = adj.get(current);
      if (!neighbors) continue;
      for (const next of neighbors) {
        if (visited.has(next)) continue;
        const nextDepth = depth + 1;
        if (nextDepth === MAX_DEPTH) depthBoundary = true;
        visited.set(next, nextDepth);
        queue.push([next, nextDepth]);
      }
    }
    visited.delete(startId);
    return { visited, depthBoundary };
  };

  const blastRadius: BlastRadiusEntry[] = items.map((item) => {
    const { visited: downDepths, depthBoundary } = bfsDepths(item.id, downstreamAdj);
    let directDownstream = 0;
    let indirectDownstream = 0;
    let maxDepth = 0;
    for (const depth of downDepths.values()) {
      if (depth === 1) directDownstream++;
      else indirectDownstream++;
      if (depth > maxDepth) maxDepth = depth;
    }

    const { visited: upDepths } = bfsDepths(item.id, upstreamAdj);
    const openProposal = proposalByItem.get(item.id);
    return {
      item,
      directDownstream,
      indirectDownstream,
      totalDownstream: downDepths.size,
      maxDownstreamDepth: maxDepth,
      upstreamCount: upDepths.size,
      ...(openProposal ? { proposalId: openProposal.id } : {}),
      limited: depthBoundary,
    };
  });

  blastRadius.sort(
    (a, b) =>
      b.totalDownstream - a.totalDownstream ||
      b.maxDownstreamDepth - a.maxDownstreamDepth ||
      b.upstreamCount - a.upstreamCount ||
      a.item.id.localeCompare(b.item.id),
  );

  // Detect confirmed dependencies whose cited SourceVersion has a newer numeric version.
  const allSources = store
    .query(`MATCH (s:SourceVersion) RETURN s LIMIT ${WORKSPACE_LIMITS.sources + 1}`)
    .rows.map((r) => props<SourceVersion>(r.s));
  const sourcesByDoc = new Map<string, SourceVersion[]>();
  for (const s of allSources) {
    const list = sourcesByDoc.get(s.documentId);
    if (list) list.push(s);
    else sourcesByDoc.set(s.documentId, [s]);
  }
  const confirmedEdges = store.query(
    `MATCH (a:Item)-[r:DEPENDS_ON]->(b:Item)
WHERE r.status = 'confirmed'
MATCH (e:Evidence {id: r.evidenceId})-[:FROM_SOURCE]->(s:SourceVersion)
RETURN r.id AS dependencyId, a AS fromItem, b AS toItem, e.id AS evidenceId, s AS source
ORDER BY r.id LIMIT ${WORKSPACE_LIMITS.dependencies}`,
  ).rows;
  const staleDependencies: StaleDependency[] = [];
  for (const row of confirmedEdges) {
    const source = props<SourceVersion>(row.source);
    const versions = sourcesByDoc.get(source.documentId) ?? [];
    const latest = newerSourceVersion(source, versions);
    if (!latest) continue;
    const fromItem = props<Item>(row.fromItem);
    const toItem = props<Item>(row.toItem);
    staleDependencies.push({
      dependencyId: String(row.dependencyId),
      from: { id: fromItem.id, title: fromItem.title, kind: fromItem.kind },
      to: { id: toItem.id, title: toItem.title, kind: toItem.kind },
      evidenceId: String(row.evidenceId),
      sourceId: source.id,
      sourceTitle: source.title,
      currentVersion: source.version,
      latestVersion: latest.version,
      latestSourceId: latest.id,
    });
  }

  const countOf = (cypher: string) => Number(store.query(cypher).rows[0]?.count ?? 0);
  const summary = {
    totalItems: items.length,
    confirmedDependencies: countOf(
      "MATCH ()-[r:DEPENDS_ON]->() WHERE r.status = 'confirmed' RETURN count(r) AS count",
    ),
    proposedCandidates: countOf(
      "MATCH ()-[r:DEPENDS_ON]->() WHERE r.status = 'proposed' RETURN count(r) AS count",
    ),
    sourceVersions: allSources.length,
    appliedChanges: countOf('MATCH (c:Change) RETURN count(c) AS count'),
    recordedReviews: countOf(
      "MATCH (r:Review) WHERE r.status <> 'pending' RETURN count(r) AS count",
    ),
    reviewEvents: countOf('MATCH (h:ReviewEvent) RETURN count(h) AS count'),
    storageMode: store.storageMode(),
  };

  return {
    blastRadius,
    staleDependencies,
    summary,
    telemetry: {
      engine: store.engineName(),
      version: store.engineVersion(),
      elapsedMs: roundMs(performance.now() - started),
    },
  };
}

export function loadCuratedCaseFixture(
  store: RippleStoreCore,
  ingestion: Ingestion,
  caseName: CuratedCaseId,
  fixture: CuratedFixtureData,
): LoadedCaseResponse {
  // Check if this curated case's proposal is already loaded in the workspace (idempotent).
  const workspace = store.workspace();
  const existingProposal = workspace.proposals.find((p) => p.after === fixture.proposal.after);
  if (existingProposal) {
    const reviewItemTitle = fixture.items.find((i) => i.key === fixture.review.item)?.title;
    const selectedItem = workspace.items.find((i) => i.title === reviewItemTitle);
    return {
      caseName,
      alreadyLoaded: true,
      proposal: existingProposal,
      selectedItemId: selectedItem?.id ?? existingProposal.itemId,
      summary: {
        sources: fixture.sources.length,
        items: fixture.items.length,
        relations: fixture.relations.length,
      },
    };
  }

  // Preflight workspace caps before issuing any writes so loading never leaves partial records.
  if (workspace.sources.length + fixture.sources.length > WORKSPACE_LIMITS.sources) {
    throw new AppError(
      422,
      'WORKSPACE_LIMIT',
      `Not enough SourceVersion capacity remaining (max ${WORKSPACE_LIMITS.sources}) to load this curated case.`,
    );
  }
  if (workspace.items.length + fixture.items.length > WORKSPACE_LIMITS.items) {
    throw new AppError(
      422,
      'WORKSPACE_LIMIT',
      `Not enough Item capacity remaining (max ${WORKSPACE_LIMITS.items}) to load this curated case.`,
    );
  }
  if (workspace.dependencies.length + fixture.relations.length > WORKSPACE_LIMITS.dependencies) {
    throw new AppError(
      422,
      'WORKSPACE_LIMIT',
      `Not enough dependency capacity remaining (max ${WORKSPACE_LIMITS.dependencies}) to load this curated case.`,
    );
  }
  if (workspace.proposals.length + 1 > WORKSPACE_LIMITS.proposals) {
    throw new AppError(
      422,
      'WORKSPACE_LIMIT',
      `Not enough Proposal capacity remaining (max ${WORKSPACE_LIMITS.proposals}) to load this curated case.`,
    );
  }

  const sourceIds: Record<string, string> = {};
  for (const source of fixture.sources) {
    const saved = ingestion.source({
      requestId: newUuid(),
      expectedVersion: 0,
      title: source.title,
      text: source.text,
    });
    sourceIds[source.key] = saved.id;
  }

  const evidenceFor = (ref: { source: string; quote: string }) => {
    const source = fixture.sources.find((s) => s.key === ref.source)!;
    const start = source.text.indexOf(ref.quote);
    return {
      sourceId: sourceIds[ref.source],
      start,
      end: start + ref.quote.length,
      quote: ref.quote,
    };
  };

  const itemIds: Record<string, string> = {};
  for (const item of fixture.items) {
    const saved = ingestion.item({
      requestId: newUuid(),
      kind: item.kind,
      title: item.title,
      body: item.body,
      owner: item.owner ?? 'Curated case',
      evidence: evidenceFor(item.evidence),
    });
    itemIds[item.key] = saved.id;
  }

  for (const relation of fixture.relations) {
    const saved = ingestion.candidate({
      requestId: newUuid(),
      from: itemIds[relation.from],
      to: itemIds[relation.to],
      fromRevision: 1,
      toRevision: 1,
      evidence: evidenceFor(relation.evidence),
    });
    if (relation.status !== 'proposed') {
      ingestion.decide(saved.id, {
        requestId: newUuid(),
        expectedRevision: saved.revision,
        status: relation.status,
      });
    }
  }

  const proposal = ingestion.proposal({
    requestId: newUuid(),
    itemId: itemIds[fixture.proposal.target],
    expectedRevision: 1,
    after: fixture.proposal.after,
    evidence: evidenceFor(fixture.proposal.evidence),
  });

  return {
    caseName,
    alreadyLoaded: false,
    proposal,
    selectedItemId: itemIds[fixture.review.item] ?? proposal.itemId,
    summary: {
      sources: fixture.sources.length,
      items: fixture.items.length,
      relations: fixture.relations.length,
    },
  };
}
