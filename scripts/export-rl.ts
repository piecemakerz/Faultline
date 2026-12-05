// Export a self-contained single-file Relate (.rl) database for any curated case,
// then reopen and verify it in a separate read-only process.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { caseNames, type CaseName } from './evaluation/case.js';

function parseArgs(argv: string[]) {
  let caseName: CaseName = 'ripple-review-contract';
  let outPath = '';
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--case') {
      const value = argv[++i];
      if (!caseNames.includes(value as CaseName))
        throw new Error(`Unknown case: ${value}. Use one of: ${caseNames.join(', ')}`);
      caseName = value as CaseName;
    } else if (arg === '--out') {
      outPath = argv[++i] ?? '';
    } else {
      throw new Error(`Unexpected argument: ${arg}`);
    }
  }
  if (!outPath) {
    const base = join(
      process.env.LOCALAPPDATA || join(homedir(), '.local', 'share'),
      'Ripple',
      'exports',
    );
    outPath = join(base, `ripple-${caseName}.rl`);
  }
  const resolved = resolve(outPath);
  if (!resolved.endsWith('.rl')) throw new Error('Output path must end with .rl');
  return { caseName, outPath: resolved };
}

export function exportSingleFileStore(caseName: CaseName, outPath: string) {
  const resolved = resolve(outPath);
  if (!resolved.endsWith('.rl')) throw new Error('Output path must end with .rl');
  mkdirSync(dirname(resolved), { recursive: true });
  if (existsSync(resolved)) rmSync(resolved, { force: true });

  const worker = fileURLToPath(new URL('./export-rl-worker.ts', import.meta.url));
  const write = spawnSync(
    process.execPath,
    ['--import', 'tsx', worker, 'write', resolved, caseName],
    {
      encoding: 'utf8',
      timeout: 30000,
    },
  );
  if (write.status !== 0) {
    throw new Error(
      write.stderr || write.stdout || write.error?.message || 'RL export write failed',
    );
  }
  const written = JSON.parse(write.stdout.trim()) as {
    caseName: CaseName;
    changeId: string;
    selectedItemId: string;
    impactedItems: number;
  };
  assert.ok(existsSync(resolved) && statSync(resolved).isFile(), 'Expected single .rl file');

  const bytes = readFileSync(resolved);
  const sha256 = createHash('sha256').update(bytes).digest('hex');

  const verify = spawnSync(
    process.execPath,
    ['--import', 'tsx', worker, 'verify', resolved, caseName, written.changeId],
    { encoding: 'utf8', timeout: 30000 },
  );
  if (verify.status !== 0) {
    throw new Error(
      verify.stderr || verify.stdout || verify.error?.message || 'RL read-only verify failed',
    );
  }
  const verified = JSON.parse(verify.stdout.trim()) as {
    readOnly: boolean;
    storageMode: string;
    impactedItems: number;
    confirmedDependencies: number;
    reviewStatus: string;
    elapsedMs: number;
  };
  // Verify read-only inspection did not mutate the .rl bytes.
  assert.equal(createHash('sha256').update(readFileSync(resolved)).digest('hex'), sha256);

  return {
    ok: true,
    file: resolved,
    bytes: bytes.length,
    sha256,
    caseName,
    changeId: written.changeId,
    selectedItemId: written.selectedItemId,
    verified,
    commands: {
      mcp: `npm run mcp -- --db "${resolved}"`,
      start: `RIPPLE_DB_PATH="${resolved}" npm start`,
      cypher: `relate query "${resolved}" "MATCH p=(i:Item)-[:DEPENDS_ON*1..8]->(a:Item) WHERE all(r IN relationships(p) WHERE r.status = 'confirmed') RETURN p"`,
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { caseName, outPath } = parseArgs(process.argv.slice(2));
  console.log(JSON.stringify(exportSingleFileStore(caseName, outPath), null, 2));
}
