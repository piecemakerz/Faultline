// End-to-end stdio smoke test for the local Relate MCP server using a temporary .rl file.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportSingleFileStore } from './export-rl.js';

const dir = mkdtempSync(join(tmpdir(), 'ripple-mcp-smoke-'));
const rlPath = join(dir, 'ripple-smoke.rl');

async function run() {
  const exported = exportSingleFileStore('ripple-review-contract', rlPath);
  const mcpEntry = fileURLToPath(new URL('../server/mcp.ts', import.meta.url));
  const child = spawn(process.execPath, ['--import', 'tsx', mcpEntry, '--db', rlPath], {
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  const pending = new Map<number, (msg: Record<string, unknown>) => void>();
  child.stdout.on('data', (chunk: Buffer) => {
    stdout += chunk.toString('utf8');
    let nl = stdout.indexOf('\n');
    while (nl >= 0) {
      const line = stdout.slice(0, nl).trim();
      stdout = stdout.slice(nl + 1);
      if (line) {
        const msg = JSON.parse(line) as Record<string, unknown>;
        const id = msg.id as number;
        const resolver = pending.get(id);
        if (resolver) {
          pending.delete(id);
          resolver(msg);
        }
      }
      nl = stdout.indexOf('\n');
    }
  });
  child.stderr.on('data', (chunk: Buffer) => {
    stderr += chunk.toString('utf8');
  });

  function send(id: number, method: string, params?: Record<string, unknown>) {
    return new Promise<Record<string, unknown>>((resolveMsg, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`MCP timeout waiting for ${method}. stderr=${stderr}`)),
        15000,
      );
      pending.set(id, (msg) => {
        clearTimeout(timer);
        resolveMsg(msg);
      });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }

  try {
    const init = await send(1, 'initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'ripple-smoke', version: '1.0' },
    });
    assert.equal(
      (init.result as { serverInfo: { name: string } }).serverInfo.name,
      'ripple-relate-mcp',
    );
    const list = await send(2, 'tools/list');
    const tools = (list.result as { tools: { name: string }[] }).tools;
    assert.equal(tools.length, 7);

    const overview = await send(3, 'tools/call', {
      name: 'ripple_workspace_overview',
      arguments: {},
    });
    const overviewData = JSON.parse(
      (overview.result as { content: { text: string }[] }).content[0].text,
    );
    assert.equal(overviewData.database.storage, 'Single-file (.rl)');

    const trace = await send(4, 'tools/call', {
      name: 'ripple_trace_impact',
      arguments: { query: 'Review writes accept status and reason' },
    });
    const traceData = JSON.parse((trace.result as { content: { text: string }[] }).content[0].text);
    assert.equal(traceData.result.impacts.length, 4);
    assert.equal(traceData.telemetry.engine, 'Relate');

    const insights = await send(5, 'tools/call', {
      name: 'ripple_graph_insights',
      arguments: {},
    });
    const insightsData = JSON.parse(
      (insights.result as { content: { text: string }[] }).content[0].text,
    );
    assert.ok(insightsData.blastRadius.length >= 6);

    console.log(
      JSON.stringify(
        {
          ok: true,
          rlBytes: exported.bytes,
          tools: tools.map((t) => t.name),
          storageMode: overviewData.database.storage,
          tracedImpacts: traceData.result.impacts.length,
          relateElapsedMs: traceData.telemetry.elapsedMs,
        },
        null,
        2,
      ),
    );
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
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void run().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
