import { randomUUID } from 'node:crypto';
import type { NodeValue, PathValue } from '@relate/relate';
import type {
  BlastRadiusEntry,
  CuratedCaseId,
  Item,
  LoadedCaseResponse,
  Proposal,
  SourceVersion,
  StaleDependency,
  WorkspaceInsights,
} from '../shared/types.js';
import { newerSourceVersion } from '../shared/source-freshness.js';
import { caseNames, loadCase } from '../scripts/evaluation/case.js';
import { AppError } from './errors.js';
import type { Ingestion } from './ingestion.js';
import { IMPACT_QUERY, MAX_DEPTH, MAX_PATHS, UPSTREAM_QUERY, type RippleStore } from './store.js';

const props = <T>(value: unknown): T => (value as NodeValue).properties as T;
const roundMs = (value: number) => Math.round(value * 1000) / 1000;

export function readInsights(store: RippleStore): WorkspaceInsights {
  const started = performance.now();
  const items = store
    .query('MATCH (i:Item) RETURN i ORDER BY i.id LIMIT 101')
    .rows.map((r) => props<Item>(r.i));
  const proposals = store
    .query('MATCH (p:Proposal) RETURN p LIMIT 101')
    .rows.map((r) => props<Proposal>(r.p));
  const proposalByItem = new Map<string, Proposal>();
  for (const proposal of proposals) {
    if (!proposalByItem.has(proposal.itemId)) proposalByItem.set(proposal.itemId, proposal);
  }

  const blastRadius: BlastRadiusEntry[] = items.map((item) => {
    const downRows = store.query(IMPACT_QUERY, { id: item.id }).rows;
    const minDepthByDependent = new Map<string, number>();
    let maxDepth = 0;
    let depthBoundary = false;
    for (const row of downRows.slice(0, MAX_PATHS)) {
      const raw = row.p as PathValue;
      const nodes = raw.filter((n) => n.kind === 'node').map((n) => props<Item>(n));
      const hops = nodes.length - 1;
      depthBoundary ||= hops === MAX_DEPTH;
      const dependentId = nodes[0].id;
      const prev = minDepthByDependent.get(dependentId);
      if (prev === undefined || hops < prev) minDepthByDependent.set(dependentId, hops);
      if (hops > maxDepth) maxDepth = hops;
    }
    let directDownstream = 0;
    let indirectDownstream = 0;
    for (const depth of minDepthByDependent.values()) {
      if (depth === 1) directDownstream++;
      else indirectDownstream++;
    }

    const upRows = store.query(UPSTREAM_QUERY, { id: item.id }).rows;
    const upstreamIds = new Set<string>();
    for (const row of upRows.slice(0, MAX_PATHS)) {
      const raw = row.p as PathValue;
      const nodes = raw.filter((n) => n.kind === 'node').map((n) => props<Item>(n));
      upstreamIds.add(nodes[nodes.length - 1].id);
    }

    const openProposal = proposalByItem.get(item.id);
    return {
      item,
      directDownstream,
      indirectDownstream,
      totalDownstream: minDepthByDependent.size,
      maxDownstreamDepth: maxDepth,
      upstreamCount: upstreamIds.size,
      ...(openProposal ? { proposalId: openProposal.id } : {}),
      limited: downRows.length > MAX_PATHS || depthBoundary,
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
    .query('MATCH (s:SourceVersion) RETURN s LIMIT 200')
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
ORDER BY r.id LIMIT 200`,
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

  const countOf = (cypher: string) => Number(store.query(cypher).single().count ?? 0);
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
      engine: 'Relate',
      version: '1.0.1',
      elapsedMs: roundMs(performance.now() - started),
    },
  };
}

export function loadCuratedCase(
  store: RippleStore,
  ingestion: Ingestion,
  rawCaseName: string,
): LoadedCaseResponse {
  if (!caseNames.includes(rawCaseName as CuratedCaseId)) {
    throw new AppError(400, 'UNKNOWN_CASE', `Unknown curated case: ${rawCaseName}`);
  }
  const caseName = rawCaseName as CuratedCaseId;
  const { fixture } = loadCase(caseName);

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
  if (workspace.sources.length + fixture.sources.length > 50) {
    throw new AppError(
      422,
      'WORKSPACE_LIMIT',
      'Not enough SourceVersion capacity remaining (max 50) to load this curated case.',
    );
  }
  if (workspace.items.length + fixture.items.length > 100) {
    throw new AppError(
      422,
      'WORKSPACE_LIMIT',
      'Not enough Item capacity remaining (max 100) to load this curated case.',
    );
  }
  if (workspace.dependencies.length + fixture.relations.length > 200) {
    throw new AppError(
      422,
      'WORKSPACE_LIMIT',
      'Not enough dependency capacity remaining (max 200) to load this curated case.',
    );
  }
  if (workspace.proposals.length + 1 > 100) {
    throw new AppError(
      422,
      'WORKSPACE_LIMIT',
      'Not enough Proposal capacity remaining (max 100) to load this curated case.',
    );
  }

  const sourceIds: Record<string, string> = {};
  for (const source of fixture.sources) {
    const saved = ingestion.source({
      requestId: randomUUID(),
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
      requestId: randomUUID(),
      kind: item.kind,
      title: item.title,
      body: item.body,
      owner: 'Curated case',
      evidence: evidenceFor(item.evidence),
    });
    itemIds[item.key] = saved.id;
  }

  for (const relation of fixture.relations) {
    const saved = ingestion.candidate({
      requestId: randomUUID(),
      from: itemIds[relation.from],
      to: itemIds[relation.to],
      fromRevision: 1,
      toRevision: 1,
      evidence: evidenceFor(relation.evidence),
    });
    if (relation.status !== 'proposed') {
      ingestion.decide(saved.id, {
        requestId: randomUUID(),
        expectedRevision: saved.revision,
        status: relation.status,
      });
    }
  }

  const proposal = ingestion.proposal({
    requestId: randomUUID(),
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
