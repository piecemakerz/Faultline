import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RippleStore } from '../../server/store.js';
import { caseNames, loadCase, type CaseName } from './case.js';
import {
  buildBaselineSuiteComparison,
  compareCaseBaselines,
  compareInventorySampleBaselines,
  type scoreImpact,
} from './score.js';

export function runPhase(
  mode: 'write' | 'read' | 'prepare',
  directory: string,
  caseName: CaseName = 'async-owner',
) {
  loadCase(caseName);
  const child = spawnSync(
    process.execPath,
    [
      '--import',
      'tsx',
      fileURLToPath(new URL('./worker.ts', import.meta.url)),
      mode,
      directory,
      caseName,
    ],
    {
      encoding: 'utf8',
      timeout: 30000,
    },
  );
  if (child.status !== 0)
    throw new Error(
      child.stderr || child.stdout || child.error?.message || 'Evaluation worker failed',
    );
  return JSON.parse(child.stdout.trim()) as {
    ok: boolean;
    phase: string;
    case: string;
    fixtureSha256: string;
    scores: ReturnType<typeof scoreImpact>[];
  };
}
export function runEvaluation(caseName: CaseName = 'async-owner') {
  // Ignore RIPPLE_DB_PATH and .env. Only this newly allocated directory can be removed.
  const { fixture } = loadCase(caseName);
  const directory = mkdtempSync(join(tmpdir(), 'ripple-evaluation-'));
  try {
    const phases = [runPhase('write', directory, caseName), runPhase('read', directory, caseName)];
    if (!phases.every((p) => p.ok && p.scores.every((s) => s.passed)))
      throw new Error('Evaluation failed');
    const relateByTarget = Object.fromEntries(
      phases[1].scores.map((score) => [score.target, score.actual]),
    );
    const baselines = compareCaseBaselines(caseName, fixture, relateByTarget);
    return {
      ok: true,
      caseName,
      engine: 'native Relate 1.0.1',
      phases,
      baselines,
      restart: 'passed',
      liveDatabaseOpened: false,
    };
  } finally {
    rmSync(directory, { recursive: true, force: true, maxRetries: 3, retryDelay: 300 });
  }
}

export function runInventorySampleBaseline() {
  const store = new RippleStore(':memory:');
  store.seed();
  const impact = store.impact('A1');
  const actual = impact.impacts.map((entry) => entry.item.id).sort();
  return compareInventorySampleBaselines(actual);
}

export function runSuite() {
  const cases = caseNames.map((name) => runEvaluation(name));
  const inventoryBaseline = runInventorySampleBaseline();
  const baselineComparison = buildBaselineSuiteComparison([
    inventoryBaseline,
    ...cases.map((entry) => entry.baselines),
  ]);
  return {
    ok: cases.every((c) => c.ok) && inventoryBaseline.primary.relateConfirmed.exactMatch,
    caseCount: cases.length,
    cases,
    baselineComparison,
  };
}
