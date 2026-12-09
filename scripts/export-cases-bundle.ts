// Export the curated evaluation fixtures into dist-pages/cases-bundle.json for the browser Relate WASM workbench.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CuratedCaseId } from '../shared/types.js';
import type { CuratedFixtureData } from '../server/insights-core.js';
import { caseNames, loadCase } from './evaluation/case.js';

export function buildCasesFixtureBundle(): Record<CuratedCaseId, CuratedFixtureData> {
  const bundle = {} as Record<CuratedCaseId, CuratedFixtureData>;
  for (const name of caseNames) {
    const { fixture } = loadCase(name);
    bundle[name] = {
      sources: fixture.sources.map((s) => ({ key: s.key, title: s.title, text: s.text })),
      items: fixture.items.map((i) => ({
        key: i.key,
        kind: i.kind,
        title: i.title,
        body: i.body,
        ...(i.owner ? { owner: i.owner } : {}),
        evidence: i.evidence,
      })),
      relations: fixture.relations.map((r) => ({
        from: r.from,
        to: r.to,
        status: r.status,
        evidence: r.evidence,
      })),
      proposal: fixture.proposal,
      review: fixture.review,
    };
  }
  return bundle;
}

export function writeCasesFixtureBundle(outPath: string) {
  const bundle = buildCasesFixtureBundle();
  const serialized = JSON.stringify(bundle);
  assert.equal(
    /[A-Za-z]:\\\\(?:Users|Windows|Program Files|OneDrive|Temp)/i.test(serialized) ||
      serialized.includes(process.cwd()),
    false,
    'Cases bundle must not leak local machine paths',
  );
  const resolved = resolve(outPath);
  mkdirSync(dirname(resolved), { recursive: true });
  writeFileSync(resolved, serialized, 'utf8');
  return {
    ok: true,
    file: resolved,
    bytes: Buffer.byteLength(serialized, 'utf8'),
    cases: Object.keys(bundle),
    totalSources: Object.values(bundle).reduce((s, c) => s + c.sources.length, 0),
    totalItems: Object.values(bundle).reduce((s, c) => s + c.items.length, 0),
    totalRelations: Object.values(bundle).reduce((s, c) => s + c.relations.length, 0),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outArgIndex = process.argv.indexOf('--out');
  const target =
    outArgIndex >= 0 && process.argv[outArgIndex + 1]
      ? process.argv[outArgIndex + 1]
      : 'dist-pages/cases-bundle.json';
  console.log(JSON.stringify(writeCasesFixtureBundle(target), null, 2));
}
