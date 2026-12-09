import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Database } from '@relate/relate';
import { initSync, RelateDb } from '@relate/relate-wasm';
import { decodeBase64Url, encodeBase64Url, sha256Hex } from '../shared/crypto-utils.js';
import { scanMarkdownCorpus } from '../shared/corpus-importer.js';
import { createApp } from '../server/app.js';
import { Ingestion } from '../server/ingestion.js';
import { RippleStoreCore } from '../server/store-core.js';
import { RippleStore } from '../server/store.js';
import { buildCasesFixtureBundle } from '../scripts/export-cases-bundle.js';
import { importFolderToStore } from '../scripts/import-folder.js';
import { WasmRelateDriver } from '../src/wasm-driver.js';
import { routeWasmRequest, seedWasmShowcase } from '../src/wasm-router.js';

let wasmInitialized = false;
function ensureNodeWasmInit() {
  if (wasmInitialized) return;
  const wasmBytes = readFileSync(resolve('node_modules/@relate/relate-wasm/relate_bg.wasm'));
  initSync({ module: wasmBytes });
  wasmInitialized = true;
}

test('universal sha256Hex and base64url match Node crypto across ASCII, Korean, and surrogate pairs', () => {
  for (const sample of [
    '',
    'hello world',
    'The supplier API updates inventory in real time.',
    '한국어 원문 검증 🚀 surrogate pair & multi-byte UTF-8',
    'x'.repeat(2048),
  ]) {
    const expected = createHash('sha256').update(sample).digest('hex');
    assert.equal(sha256Hex(sample), expected);
    const encoded = encodeBase64Url(sample);
    assert.equal(encoded, Buffer.from(sample, 'utf8').toString('base64url'));
    assert.equal(decodeBase64Url(encoded), sample);
  }
});

test('folder corpus importer extracts UTF-16 quotes, prunes cyclic informational links, and saves proposed-only candidates', () => {
  const plan = scanMarkdownCorpus([
    {
      relPath: 'core/schema.md',
      text: '<!---\ntitle: Core Schema\nlinkTitle: Schema\n--->\n\n# Core Schema\n\n<details>\n<summary>Table of Contents</summary>\n\n+ [Rules](#rules)\n\n</details>\n\nAll services MUST validate keys.\nSee also [Gateway](../gateway/api.md) for examples.\n',
    },
    {
      relPath: 'gateway/api.md',
      text: '# Gateway API\n\nGateway requests MUST conform to [Core Schema](../core/schema.md) rules.\n',
    },
    {
      relPath: 'client/sdk.md',
      text: '# Client SDK\n\nClient calls MUST follow [Gateway API](../gateway/api.md) contracts.\n',
    },
  ]);

  assert.equal(plan.docs.length, 3);
  const coreDoc = plan.docs.find((d) => d.relPath === 'core/schema.md');
  assert.equal(coreDoc?.owner, 'Core SIG');
  assert.ok(coreDoc?.body.startsWith('All services MUST validate keys.'));
  assert.ok(!coreDoc?.body.includes('linkTitle'));
  assert.ok(!coreDoc?.body.includes('Rules'));
  assert.equal(plan.docs.find((d) => d.relPath === 'gateway/api.md')?.owner, 'Gateway SIG');
  assert.equal(plan.docs.find((d) => d.relPath === 'client/sdk.md')?.owner, 'Client SIG');
  // Normative edges Gateway -> Core and Client -> Gateway survive; cyclic informational Core -> Gateway is pruned.
  assert.equal(plan.edges.length, 2);
  assert.ok(plan.edges.every((e) => e.normative));

  const dir = mkdtempSync(join(tmpdir(), 'faultline-folder-import-'));
  try {
    mkdirSync(join(dir, 'core'), { recursive: true });
    mkdirSync(join(dir, 'gateway'), { recursive: true });
    mkdirSync(join(dir, 'client'), { recursive: true });
    writeFileSync(
      join(dir, 'core/schema.md'),
      '# Core Schema\n\nAll services MUST validate keys.\n',
    );
    writeFileSync(
      join(dir, 'gateway/api.md'),
      '# Gateway API\n\nGateway requests MUST conform to [Core Schema](../core/schema.md) rules.\n',
    );
    writeFileSync(
      join(dir, 'client/sdk.md'),
      '# Client SDK\n\nClient calls MUST follow [Gateway API](../gateway/api.md) contracts.\n',
    );

    const store = new RippleStore(':memory:');
    store.seed();
    const summary = importFolderToStore(dir, store);
    assert.equal(summary.createdSources, 3);
    assert.equal(summary.createdItems, 3);
    assert.equal(summary.createdProposedLinks, 2);

    const ws = store.workspace();
    const coreItem = ws.items.find((i) => i.title === 'Core Schema')!;
    // Imported links start strictly as 'proposed'—confirmed impact must remain 0 until human confirmation.
    assert.equal(store.impact(coreItem.id).impacts.length, 0);
    // What-If preview reveals both 1-hop and 2-hop proposed dependents.
    assert.equal(store.whatIfImpact(coreItem.id).impacts.length, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('bundled examples/otel-spec-corpus.rl opens read-only with 80 specs, 18 impacts across 6 SIGs, and unchanged SHA-256', () => {
  const rlPath = resolve('examples/otel-spec-corpus.rl');
  const beforeHash = createHash('sha256').update(readFileSync(rlPath)).digest('hex');

  const db = Database.open(rlPath, { readOnly: true });
  const conn = db.connect();
  assert.throws(() => conn.query('CREATE (:Forbidden {id: $id})', { id: 'x' }));

  const store = new RippleStore(rlPath, { readOnly: true });
  const ws = store.workspace();
  assert.ok(ws.items.length >= 86);
  const target = ws.items.find(
    (i) => i.title === 'OpenTelemetry Common Configuration Specification',
  )!;
  assert.ok(target, 'Expected Common Configuration Specification item');
  const trace = store.traceImpact(target.id);
  assert.equal(trace.result.impacts.length, 18);
  assert.equal(trace.result.limited, false);
  const sigs = new Set(trace.result.impacts.map((imp) => imp.item.owner));
  assert.equal(sigs.size, 6);
  assert.ok(Math.max(...trace.result.impacts.map((imp) => imp.depth)) >= 5);

  const afterHash = createHash('sha256').update(readFileSync(rlPath)).digest('hex');
  assert.equal(afterHash, beforeHash);
});

test('browser Relate WASM 1.6.0 driver and router run full interactive workbench, OpenTelemetry 80-doc case, conflict guards, and engine-level read-only Cypher', () => {
  ensureNodeWasmInit();
  const db = new RelateDb();
  db.setStatementTimeout(8000);
  try {
    const driver = new WasmRelateDriver(db);
    const store = new RippleStoreCore(driver);
    const ingestion = new Ingestion(store);
    const fixtures = buildCasesFixtureBundle();
    const meta = seedWasmShowcase(store, ingestion, fixtures);

    assert.equal(meta.engine, 'Relate WASM');
    assert.equal(meta.version, '1.6.0');
    assert.equal(meta.quickCases.length, 5);

    const wsRes = routeWasmRequest(store, ingestion, fixtures, '/api/workspace', 'GET');
    assert.equal(wsRes.status, 200);
    const ws = wsRes.data as ReturnType<RippleStoreCore['workspace']>;
    assert.equal(ws.database.engine, 'Relate WASM');
    assert.ok(ws.items.length >= 100);

    // Inspect OpenTelemetry 80-doc confirmed vs What-If trace directly on WASM 1.6.0
    const otelTarget = ws.items.find(
      (i) => i.title === 'OpenTelemetry Common Configuration Specification',
    )!;
    const confirmedRes = routeWasmRequest(
      store,
      ingestion,
      fixtures,
      `/api/items/${encodeURIComponent(otelTarget.id)}/trace`,
      'GET',
    );
    assert.equal(confirmedRes.status, 200);
    const confirmedTrace = confirmedRes.data as ReturnType<RippleStoreCore['traceImpact']>;
    assert.equal(confirmedTrace.result.impacts.length, 18);
    assert.equal(confirmedTrace.telemetry.engine, 'Relate WASM');

    const whatIfRes = routeWasmRequest(
      store,
      ingestion,
      fixtures,
      `/api/items/${encodeURIComponent(otelTarget.id)}/trace?includeProposed=true`,
      'GET',
    );
    assert.equal(whatIfRes.status, 200);
    const whatIfTrace = whatIfRes.data as ReturnType<RippleStoreCore['traceImpact']>;
    assert.ok(whatIfTrace.result.impacts.length > confirmedTrace.result.impacts.length);

    // Apply OpenTelemetry proposal interactively in WASM, save a review, and verify stale revision 409 conflict
    const otelProposal = ws.proposals.find((p) => p.itemId === otelTarget.id)!;
    const applyRes = routeWasmRequest(store, ingestion, fixtures, '/api/changes', 'POST', {
      requestId: randomUUID(),
      itemId: otelProposal.itemId,
      expectedRevision: 1,
      after: otelProposal.after,
      evidenceId: otelProposal.evidenceId,
    });
    assert.equal(applyRes.status, 201);
    const applied = applyRes.data as ReturnType<RippleStoreCore['applyChange']>;
    assert.equal(applied.reviews.length, 18);

    const firstReview = applied.reviews[0];
    const save1 = routeWasmRequest(
      store,
      ingestion,
      fixtures,
      `/api/changes/${applied.change.id}/reviews/${firstReview.itemId}`,
      'PUT',
      {
        requestId: randomUUID(),
        expectedRevision: 0,
        status: 'revise',
        reason: 'Audit exporter config validation in browser WASM.',
      },
    );
    assert.equal(save1.status, 200);

    const staleSave = routeWasmRequest(
      store,
      ingestion,
      fixtures,
      `/api/changes/${applied.change.id}/reviews/${firstReview.itemId}`,
      'PUT',
      {
        requestId: randomUUID(),
        expectedRevision: 0,
        status: 'keep',
        reason: 'Stale tab overwrite attempt.',
      },
    );
    assert.equal(staleSave.status, 409);

    // Live Read-Only Cypher Console executes reads and refuses writes
    const readCypher = routeWasmRequest(store, ingestion, fixtures, '/api/cypher/query', 'POST', {
      cypher: 'MATCH (i:Item) RETURN count(i) AS total',
    });
    assert.equal(readCypher.status, 200);
    assert.ok(Number((readCypher.data as { rows: Array<{ total: number }> }).rows[0].total) >= 100);

    const blockedWrite = routeWasmRequest(store, ingestion, fixtures, '/api/cypher/query', 'POST', {
      cypher: 'CREATE (:Forbidden {id: "nope"})',
    });
    assert.ok(blockedWrite.status === 400 || blockedWrite.status === 403);
    assert.equal(store.query('MATCH (n:Forbidden) RETURN count(n) AS n').rows[0].n, 0);
  } finally {
    db.free();
  }
});

test('native Express POST /api/cypher/query runs read-only Cypher and blocks mutations', async () => {
  const store = new RippleStore(':memory:');
  store.seed();
  const server = createApp(store).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}`;
  try {
    const okRes = await fetch(`${base}/api/cypher/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cypher: 'MATCH (i:Item) RETURN i.id AS id ORDER BY id LIMIT 3' }),
    });
    assert.equal(okRes.status, 200);
    const data = (await okRes.json()) as { columns: string[]; rows: Array<{ id: string }> };
    assert.deepEqual(data.columns, ['id']);
    assert.equal(data.rows.length, 3);

    for (const bad of [
      'CREATE (:Evil {id: "1"})',
      'MATCH (i:Item) SET i.title = "hacked"',
      'MATCH (i:Item) RETURN i; DELETE i',
    ]) {
      const res = await fetch(`${base}/api/cypher/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cypher: bad }),
      });
      assert.ok(
        res.status === 400 || res.status === 403,
        `Expected block for ${bad}, got ${res.status}`,
      );
    }
    assert.equal(store.query('MATCH (n:Evil) RETURN count(n) AS c').rows[0].c, 0);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((r) => server.close(() => r()));
  }
});
