// Separate-process worker for single-file .rl Relate export and read-only verification.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { RippleStore } from '../server/store.js';
import { Ingestion } from '../server/ingestion.js';
import { loadCuratedCase, readInsights } from '../server/insights.js';
import { loadCase, type CaseName } from './evaluation/case.js';

const [mode, rlPath, caseName, changeId] = process.argv.slice(2);
assert.ok(rlPath && rlPath.endsWith('.rl'), 'Expected .rl target path');

if (mode === 'write') {
  const store = new RippleStore(rlPath);
  store.seed();
  const ingestion = new Ingestion(store);
  const loaded = loadCuratedCase(store, ingestion, caseName as CaseName);
  const { fixture } = loadCase(caseName as CaseName);
  const saved = store.applyChange({
    requestId: randomUUID(),
    itemId: loaded.proposal.itemId,
    expectedRevision: loaded.proposal.expectedRevision ?? 1,
    after: loaded.proposal.after,
    evidenceId: loaded.proposal.evidenceId,
  });
  const reviewItem = saved.reviews.find((r) => r.itemId === loaded.selectedItemId);
  assert.ok(reviewItem, 'Expected fixture review item in applied change');
  store.saveReview(saved.change.id, loaded.selectedItemId, {
    requestId: randomUUID(),
    expectedRevision: reviewItem.revision,
    status: fixture.review.status,
    reason: fixture.review.reason,
  });
  store.checkpoint();
  console.log(
    JSON.stringify({
      caseName,
      changeId: saved.change.id,
      selectedItemId: loaded.selectedItemId,
      impactedItems: saved.change.snapshot.impacts.length,
    }),
  );
} else if (mode === 'verify') {
  assert.ok(changeId, 'Expected changeId');
  const store = new RippleStore(rlPath, { readOnly: true });
  const detail = store.getChange(changeId);
  const insights = readInsights(store);
  const { fixture } = loadCase(caseName as CaseName);
  const savedReview = detail.reviews.find((r) => r.status === fixture.review.status);
  assert.ok(savedReview, 'Expected saved review status');
  assert.equal(savedReview.reason, fixture.review.reason);
  const trace = store.traceImpact(detail.change.itemId);
  assert.equal(trace.result.impacts.length, detail.change.snapshot.impacts.length);
  console.log(
    JSON.stringify({
      readOnly: true,
      storageMode: store.storageMode(),
      impactedItems: trace.result.impacts.length,
      confirmedDependencies: insights.summary.confirmedDependencies,
      reviewStatus: savedReview.status,
      elapsedMs: trace.telemetry.elapsedMs,
    }),
  );
} else {
  throw new Error(`Unsupported mode: ${mode}`);
}
