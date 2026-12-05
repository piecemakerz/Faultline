import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/app.js';
import { createApiBackend, createStoreBackend, dispatchJsonRpc, MCP_TOOLS } from '../server/mcp.js';
import { RippleStore } from '../server/store.js';
import { exportSingleFileStore } from '../scripts/export-rl.js';

test('MCP read-only Relate backend serves all read tools and blocks direct writes', async () => {
  const store = new RippleStore(':memory:');
  store.seed();
  const backend = createStoreBackend(store, 'read-only-db');

  const init = await dispatchJsonRpc(backend, {
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2024-11-05' },
  });
  assert.equal(
    (init?.result as { serverInfo: { name: string } }).serverInfo.name,
    'ripple-relate-mcp',
  );

  const list = await dispatchJsonRpc(backend, { jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.equal((list?.result as { tools: unknown[] }).tools.length, MCP_TOOLS.length);

  const trace = await dispatchJsonRpc(backend, {
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: { name: 'ripple_trace_impact', arguments: { query: 'Real-time inventory updates' } },
  });
  const traceBody = JSON.parse((trace?.result as { content: { text: string }[] }).content[0].text);
  assert.deepEqual(
    traceBody.result.impacts.map((i: { item: { id: string } }) => i.item.id).sort(),
    ['D1', 'D2', 'T1', 'T2'],
  );

  const upstream = await dispatchJsonRpc(backend, {
    jsonrpc: '2.0',
    id: 4,
    method: 'tools/call',
    params: { name: 'ripple_upstream_context', arguments: { itemId: 'T1' } },
  });
  const upBody = JSON.parse((upstream?.result as { content: { text: string }[] }).content[0].text);
  assert.deepEqual(
    upBody.dependencies.map((d: { item: { id: string } }) => d.item.id),
    ['D1', 'A1'],
  );

  const evidence = await dispatchJsonRpc(backend, {
    jsonrpc: '2.0',
    id: 5,
    method: 'tools/call',
    params: { name: 'ripple_read_evidence', arguments: { evidenceId: 'E-T1-D1' } },
  });
  const evBody = JSON.parse((evidence?.result as { content: { text: string }[] }).content[0].text);
  assert.equal(evBody.sourceId, 'S-PLAN-v1');

  const writeAttempt = await dispatchJsonRpc(backend, {
    jsonrpc: '2.0',
    id: 6,
    method: 'tools/call',
    params: {
      name: 'ripple_propose_candidate',
      arguments: {
        from: 'T3',
        to: 'A1',
        sourceId: 'S-PRD-v1',
        quote: 'The supplier API updates inventory in real time.',
      },
    },
  });
  assert.equal((writeAttempt?.result as { isError?: boolean }).isError, true);
  assert.match(
    (writeAttempt?.result as { content: { text: string }[] }).content[0].text,
    /live API mode/i,
  );
});

test('MCP live HTTP backend proposes unconfirmed candidates without auto-confirming into impacts', async () => {
  assert.throws(() => createApiBackend('https://example.com'), /loopback/i);

  const store = new RippleStore(':memory:');
  store.seed();
  const server = createApp(store).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const backend = createApiBackend(`http://127.0.0.1:${address.port}`);

  try {
    const proposed = await dispatchJsonRpc(backend, {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'ripple_propose_candidate',
        arguments: {
          from: 'T3',
          to: 'A1',
          sourceId: 'S-PRD-v1',
          quote: 'Password reset is part of the account recovery workstream.',
        },
      },
    });
    const cand = JSON.parse((proposed?.result as { content: { text: string }[] }).content[0].text);
    assert.equal(cand.status, 'proposed');

    // A proposed candidate must NOT enter confirmed impact traversal until a human confirms it.
    const impact = store.impact('A1');
    assert.equal(
      impact.impacts.some((i) => i.item.id === 'T3'),
      false,
    );

    // Non-verbatim quotes must be rejected.
    const bad = await dispatchJsonRpc(backend, {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'ripple_propose_candidate',
        arguments: {
          from: 'T2',
          to: 'D1',
          sourceId: 'S-PRD-v1',
          quote: 'Hallucinated sentence not in source.',
        },
      },
    });
    assert.equal((bad?.result as { isError?: boolean }).isError, true);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((done) => server.close(() => done()));
  }
});

test('MCP stdio process supports Content-Length framing against a real .rl file', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ripple-mcp-stdio-'));
  const rlPath = join(dir, 'case.rl');
  exportSingleFileStore('semver-deprecation', rlPath);
  const mcpEntry = fileURLToPath(new URL('../server/mcp.ts', import.meta.url));
  const child = spawn(process.execPath, ['--import', 'tsx', mcpEntry, '--db', rlPath], {
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  function sendLsp(msg: object): Promise<Record<string, unknown>> {
    return new Promise((resolveMsg, reject) => {
      let buf = Buffer.alloc(0);
      const timer = setTimeout(() => reject(new Error('MCP Content-Length timeout')), 15000);
      const onData = (chunk: Buffer) => {
        buf = Buffer.concat([buf, chunk]);
        const sep = buf.indexOf('\r\n\r\n');
        if (sep < 0) return;
        const match = buf
          .subarray(0, sep)
          .toString('utf8')
          .match(/Content-Length:\s*(\d+)/i);
        if (!match) return;
        const len = Number(match[1]);
        if (buf.length < sep + 4 + len) return;
        clearTimeout(timer);
        child.stdout.off('data', onData);
        resolveMsg(JSON.parse(buf.subarray(sep + 4, sep + 4 + len).toString('utf8')));
      };
      child.stdout.on('data', onData);
      const body = Buffer.from(JSON.stringify(msg), 'utf8');
      const header = `Content-Length: ${body.length}\r\n\r\n`;
      // Split header across chunks to verify partial-header buffering.
      child.stdin.write(header.slice(0, 8));
      setTimeout(() => {
        child.stdin.write(header.slice(8));
        child.stdin.write(body);
      }, 10);
    });
  }

  try {
    const res = await sendLsp({
      jsonrpc: '2.0',
      id: 'lsp-1',
      method: 'tools/call',
      params: { name: 'ripple_trace_impact', arguments: { query: 'Public API deprecation plan' } },
    });
    const parsed = JSON.parse((res.result as { content: { text: string }[] }).content[0].text);
    assert.equal(parsed.result.impacts.length, 5);
    assert.equal(parsed.telemetry.engine, 'Relate');
  } finally {
    child.stdin.end();
    child.kill();
    await new Promise<void>((done) => {
      const timer = setTimeout(done, 2000);
      child.once('exit', () => {
        clearTimeout(timer);
        done();
      });
    });
    rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 300 });
  }
});
