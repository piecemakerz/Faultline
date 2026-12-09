import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Database, type NodeValue, type PathValue } from '@relate/relate';
import { WORKSPACE_LIMITS } from '../shared/limits.js';
import { createApp } from '../server/app.js';
import { Ingestion } from '../server/ingestion.js';
import { loadCuratedCase, readInsights } from '../server/insights.js';
import {
  IMPACT_QUERY,
  RippleStore,
  UPSTREAM_QUERY,
  WHAT_IF_IMPACT_QUERY,
} from '../server/store.js';
import {
  edgeNewerSource,
  impactStaleEdges,
  isProposedOnlyImpact,
  pathStaleEdges,
  proposedEdgeCount,
  proposedOnlyImpacts,
  resultStaleEdges,
} from '../shared/path-signals.js';
import { exportSingleFileStore } from '../scripts/export-rl.js';

test('Relate graph insights rank blast radius, trace upstream cycles safely, and flag stale source versions', () => {
  const store = new RippleStore(':memory:');
  store.seed();
  const ingestion = new Ingestion(store);

  const trace = store.traceImpact('A1');
  assert.deepEqual(trace.result, store.impact('A1'));
  assert.equal(trace.telemetry.engine, 'Relate');
  assert.equal(trace.telemetry.cypher, IMPACT_QUERY);
  assert.equal(trace.telemetry.targetId, 'A1');
  assert.equal(trace.telemetry.graphNodes, 5);
  assert.equal(trace.telemetry.graphRelationships, 4);
  assert.ok(trace.telemetry.elapsedMs >= 0);

  const up = store.upstream('T1');
  assert.equal(up.telemetry.cypher, UPSTREAM_QUERY);
  assert.deepEqual(
    up.dependencies.map((d) => [d.item.id, d.depth]),
    [
      ['D1', 1],
      ['A1', 2],
    ],
  );
  assert.equal(store.upstream('T3').dependencies.length, 0);

  // Add a custom doc v1, two items, a confirmed link, then v2 of the same document.
  const docV1 = ingestion.source({
    requestId: randomUUID(),
    expectedVersion: 0,
    title: 'Checkout policy',
    text: 'Promo codes apply before tax. Invoice totals depend on promo code ordering.',
  });
  const promo = ingestion.item({
    requestId: randomUUID(),
    kind: 'Assumption',
    title: 'Promo before tax',
    body: 'Promo codes apply before tax.',
    owner: 'QA',
    evidence: {
      sourceId: docV1.id,
      start: 0,
      end: 'Promo codes apply before tax.'.length,
      quote: 'Promo codes apply before tax.',
    },
  });
  const invoice = ingestion.item({
    requestId: randomUUID(),
    kind: 'Task',
    title: 'Calculate invoice total',
    body: 'Invoice totals depend on promo code ordering.',
    owner: 'QA',
    evidence: {
      sourceId: docV1.id,
      start: docV1.text.indexOf('Invoice totals'),
      end: docV1.text.length,
      quote: 'Invoice totals depend on promo code ordering.',
    },
  });
  const cand = ingestion.candidate({
    requestId: randomUUID(),
    from: invoice.id,
    to: promo.id,
    fromRevision: 1,
    toRevision: 1,
    evidence: {
      sourceId: docV1.id,
      start: docV1.text.indexOf('Invoice totals'),
      end: docV1.text.length,
      quote: 'Invoice totals depend on promo code ordering.',
    },
  });
  ingestion.decide(cand.id, {
    requestId: randomUUID(),
    expectedRevision: cand.revision,
    status: 'confirmed',
  });
  // Add a reverse link to create a 2-node cycle and ensure upstream terminates safely.
  const back = ingestion.candidate({
    requestId: randomUUID(),
    from: promo.id,
    to: invoice.id,
    fromRevision: 1,
    toRevision: 1,
    evidence: {
      sourceId: docV1.id,
      start: 0,
      end: 'Promo codes apply before tax.'.length,
      quote: 'Promo codes apply before tax.',
    },
  });
  ingestion.decide(back.id, {
    requestId: randomUUID(),
    expectedRevision: back.revision,
    status: 'confirmed',
  });
  const cycleUp = store.upstream(invoice.id);
  assert.deepEqual(
    cycleUp.dependencies.map((d) => d.item.id),
    [promo.id],
  );

  // Save v2 of the same document: original v1 quote remains immutable, stale radar flags both edges.
  const docV2 = ingestion.source({
    requestId: randomUUID(),
    documentId: docV1.documentId,
    expectedVersion: 1,
    title: 'Checkout policy',
    text: 'Promo codes apply after tax in EU stores.',
  });
  const insights = readInsights(store);
  assert.equal(insights.blastRadius[0].item.id, 'A1');
  assert.equal(insights.blastRadius[0].directDownstream, 2);
  assert.equal(insights.blastRadius[0].indirectDownstream, 2);
  assert.equal(insights.blastRadius[0].totalDownstream, 4);
  assert.equal(insights.blastRadius[0].maxDownstreamDepth, 2);
  assert.equal(insights.blastRadius[0].proposalId, 'supplier-daily');

  const staleForDoc = insights.staleDependencies.filter((s) => s.sourceId === docV1.id);
  assert.equal(staleForDoc.length, 2);
  assert.equal(staleForDoc[0].currentVersion, '1');
  assert.equal(staleForDoc[0].latestVersion, '2');
  assert.equal(staleForDoc[0].latestSourceId, docV2.id);
});

test('HTTP insights, trace, upstream, and idempotent curated case loader work over loopback', async () => {
  const store = new RippleStore(':memory:');
  store.seed();
  const server = createApp(store).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}`;
  try {
    const firstLoad = await fetch(`${base}/api/cases/ripple-review-contract/load`, {
      method: 'POST',
    });
    assert.equal(firstLoad.status, 201);
    const loaded = await firstLoad.json();
    assert.equal(loaded.alreadyLoaded, false);
    assert.equal(loaded.summary.items, 6);

    // Loading a second time is idempotent and does not duplicate items.
    const countAfterFirst = (await (await fetch(`${base}/api/workspace`)).json()).items.length;
    const secondLoad = await fetch(`${base}/api/cases/ripple-review-contract/load`, {
      method: 'POST',
    });
    assert.equal(secondLoad.status, 201);
    const reloaded = await secondLoad.json();
    assert.equal(reloaded.alreadyLoaded, true);
    assert.equal(reloaded.proposal.id, loaded.proposal.id);
    assert.equal(
      (await (await fetch(`${base}/api/workspace`)).json()).items.length,
      countAfterFirst,
    );

    const trace = await (await fetch(`${base}/api/items/${loaded.proposal.itemId}/trace`)).json();
    assert.equal(trace.result.impacts.length, 4);
    assert.equal(trace.telemetry.engine, 'Relate');

    const up = await (await fetch(`${base}/api/items/${loaded.selectedItemId}/upstream`)).json();
    assert.equal(up.dependencies.length, 2);

    const insights = await (await fetch(`${base}/api/insights`)).json();
    assert.ok(
      insights.blastRadius.some(
        (b: { item: { id: string }; totalDownstream: number }) =>
          b.item.id === loaded.proposal.itemId && b.totalDownstream === 4,
      ),
    );

    const badCase = await fetch(`${base}/api/cases/not-a-case/load`, { method: 'POST' });
    assert.equal(badCase.status, 400);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((done) => server.close(() => done()));
  }
});

test('loadCuratedCase preflights workspace capacity and leaves zero partial records on limit rejection', () => {
  const store = new RippleStore(':memory:');
  store.seed();
  const ingestion = new Ingestion(store);
  // Seed already has 3 sources; leave only 4 slots remaining while ripple-review-contract needs 6.
  const fillTarget = WORKSPACE_LIMITS.sources - 4;
  for (let i = store.workspace().sources.length; i < fillTarget; i++) {
    ingestion.source({
      requestId: randomUUID(),
      expectedVersion: 0,
      title: `Fill doc ${i}`,
      text: `Filler source text ${i}`,
    });
  }
  const beforeCount = store.workspace().sources.length;
  assert.equal(beforeCount, fillTarget);
  assert.throws(() => {
    loadCuratedCase(store, ingestion, 'ripple-review-contract');
  }, /Not enough SourceVersion capacity/);
  // Preflight prevented partial writes.
  assert.equal(store.workspace().sources.length, beforeCount);
});

test('exportSingleFileStore produces a verified immutable .rl Relate database reopened read-only in a separate process', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ripple-rl-test-'));
  const rlPath = join(dir, 'ripple-api.rl');
  try {
    const exported = exportSingleFileStore('ripple-review-contract', rlPath);
    assert.equal(exported.ok, true);
    assert.ok(exported.bytes > 0);
    assert.equal(exported.verified.readOnly, true);
    assert.equal(exported.verified.storageMode, 'Single-file (.rl)');
    assert.equal(exported.verified.impactedItems, 4);
    assert.equal(exported.verified.reviewStatus, 'defer');
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 300 });
  }
});

test('bundled examples/ripple-review-contract.rl opens read-only with intact graph, defer review, and unchanged SHA-256', () => {
  const rlPath = resolve('examples/ripple-review-contract.rl');
  const readme = readFileSync(resolve('examples/README.md'), 'utf8');
  const beforeHash = createHash('sha256').update(readFileSync(rlPath)).digest('hex');
  assert.ok(readme.includes(beforeHash), 'examples/README.md must record the exact .rl SHA-256');

  const db = Database.open(rlPath, { readOnly: true });
  const conn = db.connect();
  const pathResult = conn.query(
    `MATCH p=(dep:Item)-[:DEPENDS_ON*1..8]->(target:Item {title: $title})
     WHERE all(r IN relationships(p) WHERE r.status = 'confirmed')
     RETURN p`,
    { title: 'Review writes accept status and reason' },
  );
  const paths = pathResult.rows.map((row) =>
    (row.p as PathValue)
      .filter((entry): entry is NodeValue => entry.kind === 'node')
      .map((node) => String(node.properties.title)),
  );
  const impactedTitles = [...new Set(paths.map((nodes) => nodes[0]))].sort();
  assert.equal(impactedTitles.length, 4);
  assert.ok(
    paths.some(
      (nodes) =>
        nodes.length === 3 &&
        nodes[0] === 'Rebuild the judge store after the API change' &&
        nodes[1] === 'Update both evaluation review writes' &&
        nodes[2] === 'Review writes accept status and reason',
    ),
    'Expected 2-hop BUNDLE > WORKER > API path',
  );
  assert.equal(impactedTitles.includes('Keep the language preference'), false);

  const reviewRows = conn.query(
    `MATCH (r:Review)-[:FOR_ITEM]->(i:Item {title: $title})
     RETURN r.status AS status, r.reason AS reason`,
    { title: 'Rebuild the judge store after the API change' },
  ).rows;
  assert.equal(reviewRows.length, 1);
  assert.equal(reviewRows[0].status, 'defer');
  assert.match(String(reviewRows[0].reason), /Rebuild the judge store/);

  assert.throws(() => {
    conn.query(`CREATE (:Probe {name: $name})`, { name: 'forbidden' });
  });

  const store = new RippleStore(rlPath, { readOnly: true });
  assert.equal(store.storageMode(), 'Single-file (.rl)');
  const insights = readInsights(store);
  assert.ok(insights.summary.confirmedDependencies >= 8);

  const afterHash = createHash('sha256').update(readFileSync(rlPath)).digest('hex');
  assert.equal(afterHash, beforeHash, 'Read-only inspection must not mutate bundled .rl bytes');
  const exampleFiles = readdirSync(resolve('examples')).sort();
  assert.deepEqual(exampleFiles, ['README.md', 'otel-spec-corpus.rl', 'ripple-review-contract.rl']);
});

test('What-If preview surfaces proposed SemVer candidates and terminates cycles while keeping default impact and Apply confirmed-only', async () => {
  const store = new RippleStore(':memory:');
  store.seed();
  const ingestion = new Ingestion(store);
  const loaded = loadCuratedCase(store, ingestion, 'semver-deprecation');
  const deprecateId = loaded.proposal.itemId;

  // Default confirmed impact excludes PROPOSED, REJECTED, and METADATA.
  const confirmed = store.impact(deprecateId);
  assert.equal(confirmed.impacts.length, 5);
  assert.equal(confirmed.includesProposed, undefined);
  assert.equal(
    confirmed.impacts.some((i) => i.item.title === 'Unconfirmed deprecation audit'),
    false,
  );

  // What-If read-only query reaches PROPOSED but still excludes REJECTED and METADATA.
  const whatIfTrace = store.traceWhatIfImpact(deprecateId);
  assert.equal(whatIfTrace.telemetry.cypher, WHAT_IF_IMPACT_QUERY);
  assert.equal(whatIfTrace.result.includesProposed, true);
  assert.equal(whatIfTrace.result.impacts.length, 6);
  const proposedItems = proposedOnlyImpacts(whatIfTrace.result);
  assert.equal(proposedItems.length, 1);
  assert.equal(proposedItems[0].item.title, 'Unconfirmed deprecation audit');
  assert.equal(isProposedOnlyImpact(proposedItems[0]), true);
  assert.equal(proposedEdgeCount(whatIfTrace.result), 1);
  assert.equal(
    whatIfTrace.result.impacts.some((i) => i.item.title === 'Rejected metadata dependency'),
    false,
  );
  assert.equal(
    whatIfTrace.result.impacts.some((i) => i.item.title === 'Ignore build metadata in precedence'),
    false,
  );

  // Create a cycle via proposed edges (DEPRECATE -> PROPOSED -> DEPRECATE) and ensure What-If terminates cleanly without target self-impact.
  const proposedItem = proposedItems[0].item;
  const deprecateEvidence = store.query(
    'MATCH (i:Item {id:$id})-[:EVIDENCED_BY]->(e:Evidence) RETURN e.id AS id LIMIT 1',
    { id: deprecateId },
  ).rows[0].id as string;
  const ev = store.getEvidence(deprecateEvidence);
  ingestion.candidate({
    requestId: randomUUID(),
    from: deprecateId,
    to: proposedItem.id,
    fromRevision: 1,
    toRevision: 1,
    evidence: {
      sourceId: ev.sourceId,
      start: ev.start,
      end: ev.end,
      quote: ev.quote,
    },
  });
  const cyclicWhatIf = store.whatIfImpact(deprecateId);
  assert.equal(cyclicWhatIf.impacts.length, 6);
  assert.equal(
    cyclicWhatIf.impacts.some((i) => i.item.id === deprecateId),
    false,
  );

  // HTTP endpoint check for includeProposed=true / false / invalid.
  const server = createApp(store).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}`;
  try {
    const httpDefault = await (await fetch(`${base}/api/items/${deprecateId}/impact`)).json();
    assert.equal(httpDefault.impacts.length, 5);
    const httpWhatIf = await (
      await fetch(`${base}/api/items/${deprecateId}/impact?includeProposed=true`)
    ).json();
    assert.equal(httpWhatIf.impacts.length, 6);
    assert.equal(httpWhatIf.includesProposed, true);
    const httpWhatIfTrace = await (
      await fetch(`${base}/api/items/${deprecateId}/trace?includeProposed=true`)
    ).json();
    assert.equal(httpWhatIfTrace.telemetry.cypher, WHAT_IF_IMPACT_QUERY);
    const badParam = await fetch(`${base}/api/items/${deprecateId}/impact?includeProposed=maybe`);
    assert.equal(badParam.status, 400);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((done) => server.close(() => done()));
  }

  // Applying the change MUST still exclude PROPOSED from snapshot and created reviews.
  const applied = store.applyChange({
    requestId: randomUUID(),
    itemId: deprecateId,
    expectedRevision: 1,
    after: loaded.proposal.after,
    evidenceId: loaded.proposal.evidenceId,
  });
  assert.equal(applied.change.snapshot.impacts.length, 5);
  assert.equal(applied.reviews.length, 5);
  assert.equal(
    applied.reviews.some((r) => r.itemId === proposedItem.id),
    false,
  );
});

test('path weakest-link signals detect older source versions on live and frozen snapshots without mutating original evidence', () => {
  const store = new RippleStore(':memory:');
  store.seed();
  const ingestion = new Ingestion(store);

  const docV1 = ingestion.source({
    requestId: randomUUID(),
    expectedVersion: 0,
    title: 'Billing rules',
    text: 'Invoices settle in USD. Receipts print the settled currency.',
  });
  const baseRule = ingestion.item({
    requestId: randomUUID(),
    kind: 'Assumption',
    title: 'USD settlement',
    body: 'Invoices settle in USD.',
    owner: 'QA',
    evidence: {
      sourceId: docV1.id,
      start: 0,
      end: 'Invoices settle in USD.'.length,
      quote: 'Invoices settle in USD.',
    },
  });
  const receipt = ingestion.item({
    requestId: randomUUID(),
    kind: 'Task',
    title: 'Print settled currency',
    body: 'Receipts print the settled currency.',
    owner: 'QA',
    evidence: {
      sourceId: docV1.id,
      start: docV1.text.indexOf('Receipts print'),
      end: docV1.text.length,
      quote: 'Receipts print the settled currency.',
    },
  });
  const cand = ingestion.candidate({
    requestId: randomUUID(),
    from: receipt.id,
    to: baseRule.id,
    fromRevision: 1,
    toRevision: 1,
    evidence: {
      sourceId: docV1.id,
      start: docV1.text.indexOf('Receipts print'),
      end: docV1.text.length,
      quote: 'Receipts print the settled currency.',
    },
  });
  ingestion.decide(cand.id, {
    requestId: randomUUID(),
    expectedRevision: cand.revision,
    status: 'confirmed',
  });

  // Before v2 exists: zero stale edges.
  const freshImpact = store.impact(baseRule.id);
  assert.equal(resultStaleEdges(freshImpact).length, 0);

  // Snapshot before v2 exists.
  const applied = store.applyChange({
    requestId: randomUUID(),
    itemId: baseRule.id,
    expectedRevision: 1,
    after: 'Invoices settle in EUR or USD.',
    evidenceId: cand.evidenceId,
  });

  // Save v2 of the same document: live impact and snapshot + current sources both flag the stale edge while v1 quote stays intact.
  const docV2 = ingestion.source({
    requestId: randomUUID(),
    documentId: docV1.documentId,
    expectedVersion: 1,
    title: 'Billing rules',
    text: 'Invoices settle in EUR or USD. Receipts show ISO currency codes.',
  });
  const liveImpact = store.impact(baseRule.id);
  assert.equal(resultStaleEdges(liveImpact).length, 1);
  assert.equal(impactStaleEdges(liveImpact.impacts[0]).length, 1);
  assert.equal(pathStaleEdges(liveImpact.impacts[0].paths[0]).length, 1);
  const staleEdge = liveImpact.impacts[0].paths[0].edges[0];
  assert.equal(edgeNewerSource(staleEdge)?.id, docV2.id);
  assert.equal(staleEdge.evidence?.source.version, '1');
  assert.equal(staleEdge.evidence?.quote, 'Receipts print the settled currency.');

  // Frozen snapshot had no newerSource when saved, yet passing workspace.sources detects v2 cleanly.
  const workspaceSources = store.workspace().sources;
  assert.equal(resultStaleEdges(applied.change.snapshot).length, 0);
  assert.equal(resultStaleEdges(applied.change.snapshot, workspaceSources).length, 1);
});
