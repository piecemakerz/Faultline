import type { ImpactResult } from '../../shared/types.js';
import { digest, items as sampleItems } from '../../server/sample.js';
import { evaluationCase, type EvaluationCase, type QueryCase } from './case.js';

export interface IdentityMap {
  items: Record<string, string>;
  sources: Record<string, string>;
}
export interface BaselineItem {
  key: string;
  title: string;
  body: string;
  owner?: string;
}
export interface BaselineMetrics {
  expected: string[];
  predicted: string[];
  truePositives: number;
  falsePositives: string[];
  falseNegatives: string[];
  precision: number | null;
  recall: number | null;
  f1: number | null;
  exactMatch: boolean;
}
export interface QueryBaselineComparison {
  target: string;
  itemCount: number;
  distinctOwners: number;
  queryTerms: string[];
  relateConfirmed: BaselineMetrics;
  keywordSearch: BaselineMetrics;
  sameOwner: BaselineMetrics;
}
export interface CaseBaselineSummary {
  caseKey: string;
  caseId: string;
  target: string;
  primary: QueryBaselineComparison;
  queries: QueryBaselineComparison[];
}
export interface MethodAggregate {
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  exactMatches: number;
  caseCount: number;
  precision: number | null;
  recall: number | null;
  f1: number | null;
}
export interface BaselineSuiteComparison {
  scopeNote: string;
  cases: CaseBaselineSummary[];
  aggregate: {
    relateConfirmed: MethodAggregate;
    keywordSearch: MethodAggregate;
    sameOwner: MethodAggregate;
  };
  markdownTable: string[];
}

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'are',
  'was',
  'were',
  'has',
  'have',
  'had',
  'not',
  'but',
  'with',
  'from',
  'that',
  'this',
  'into',
  'its',
  'can',
  'will',
  'all',
  'any',
  'each',
  'both',
  'one',
  'two',
  'when',
  'where',
  'before',
  'after',
  'only',
  'does',
  'must',
  'should',
  'may',
  'our',
  'your',
  'use',
  'used',
  'using',
]);

const equalSet = (a: string[], b: string[]) =>
  a.length === b.length && [...a].sort().every((v, i) => v === [...b].sort()[i]);
const round4 = (value: number) => Number(value.toFixed(4));

export function tokenizeKeywords(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return [...new Set(matches.filter((token) => token.length >= 3 && !STOPWORDS.has(token)))].sort();
}

export function scorePredictionSet(expected: string[], predicted: string[]): BaselineMetrics {
  const gold = [...new Set(expected)].sort();
  const pred = [...new Set(predicted)].sort();
  const goldSet = new Set(gold);
  const predSet = new Set(pred);
  const truePositives = pred.filter((id) => goldSet.has(id)).length;
  const falsePositives = pred.filter((id) => !goldSet.has(id));
  const falseNegatives = gold.filter((id) => !predSet.has(id));
  const precision = pred.length ? round4(truePositives / pred.length) : null;
  const recall = gold.length ? round4(truePositives / gold.length) : null;
  const f1 =
    pred.length && gold.length
      ? round4(
          (2 * truePositives) / (2 * truePositives + falsePositives.length + falseNegatives.length),
        )
      : null;
  return {
    expected: gold,
    predicted: pred,
    truePositives,
    falsePositives,
    falseNegatives,
    precision,
    recall,
    f1,
    exactMatch: falsePositives.length === 0 && falseNegatives.length === 0,
  };
}

export function evaluateBaselinesForQuery(
  items: BaselineItem[],
  targetKey: string,
  expected: string[],
  relateActual: string[],
): QueryBaselineComparison {
  const target = items.find((item) => item.key === targetKey);
  if (!target) throw new Error(`Unknown baseline target: ${targetKey}`);
  const queryTerms = tokenizeKeywords(target.title);
  const querySet = new Set(queryTerms);
  const others = items.filter((item) => item.key !== targetKey);
  const keywordPredicted = others
    .filter((item) =>
      tokenizeKeywords(`${item.title} ${item.body}`).some((token) => querySet.has(token)),
    )
    .map((item) => item.key);
  const ownerPredicted = target.owner
    ? others.filter((item) => item.owner === target.owner).map((item) => item.key)
    : [];
  const distinctOwners = new Set(items.map((item) => item.owner).filter(Boolean)).size;
  return {
    target: targetKey,
    itemCount: items.length,
    distinctOwners,
    queryTerms,
    relateConfirmed: scorePredictionSet(expected, relateActual),
    keywordSearch: scorePredictionSet(expected, keywordPredicted),
    sameOwner: scorePredictionSet(expected, ownerPredicted),
  };
}

export function compareCaseBaselines(
  caseKey: string,
  fixture: EvaluationCase,
  relateActualByTarget: Record<string, string[]>,
  defaultOwner = 'Evaluation maintainer',
): CaseBaselineSummary {
  const items: BaselineItem[] = fixture.items.map((item) => ({
    key: item.key,
    title: item.title,
    body: item.body,
    owner: item.owner ?? defaultOwner,
  }));
  const queries = fixture.queries.map((query) => {
    const expected = [...new Set(query.paths.map((path) => path[0]))];
    const actual = relateActualByTarget[query.target];
    if (!actual) throw new Error(`Missing Relate result for baseline target: ${query.target}`);
    return evaluateBaselinesForQuery(items, query.target, expected, actual);
  });
  const primary = queries.find((query) => query.target === fixture.proposal.target);
  if (!primary) throw new Error(`Missing primary baseline query: ${fixture.proposal.target}`);
  return {
    caseKey,
    caseId: fixture.id,
    target: fixture.proposal.target,
    primary,
    queries,
  };
}

export function compareInventorySampleBaselines(relateActualForA1: string[]): CaseBaselineSummary {
  const items: BaselineItem[] = sampleItems.map((item) => ({
    key: item.id,
    title: item.title,
    body: item.body,
    owner: item.owner,
  }));
  const primary = evaluateBaselinesForQuery(
    items,
    'A1',
    ['D1', 'D2', 'T1', 'T2'],
    relateActualForA1,
  );
  return {
    caseKey: 'inventory-sample',
    caseId: 'built-in-inventory-sample-v1',
    target: 'A1',
    primary,
    queries: [primary],
  };
}

function aggregateMethod(metrics: BaselineMetrics[]): MethodAggregate {
  const truePositives = metrics.reduce((sum, item) => sum + item.truePositives, 0);
  const falsePositives = metrics.reduce((sum, item) => sum + item.falsePositives.length, 0);
  const falseNegatives = metrics.reduce((sum, item) => sum + item.falseNegatives.length, 0);
  const exactMatches = metrics.filter((item) => item.exactMatch).length;
  const predTotal = truePositives + falsePositives;
  const goldTotal = truePositives + falseNegatives;
  const precision = predTotal ? round4(truePositives / predTotal) : null;
  const recall = goldTotal ? round4(truePositives / goldTotal) : null;
  const f1 =
    predTotal && goldTotal
      ? round4((2 * truePositives) / (2 * truePositives + falsePositives + falseNegatives))
      : null;
  return {
    truePositives,
    falsePositives,
    falseNegatives,
    exactMatches,
    caseCount: metrics.length,
    precision,
    recall,
    f1,
  };
}

const fmtMetric = (value: number | null) => (value === null ? 'n/a' : value.toFixed(2));
const fmtSet = (values: string[]) => (values.length ? values.join(', ') : 'none');

export function buildBaselineSuiteComparison(
  cases: CaseBaselineSummary[],
): BaselineSuiteComparison {
  const aggregate = {
    relateConfirmed: aggregateMethod(cases.map((entry) => entry.primary.relateConfirmed)),
    keywordSearch: aggregateMethod(cases.map((entry) => entry.primary.keywordSearch)),
    sameOwner: aggregateMethod(cases.map((entry) => entry.primary.sameOwner)),
  };
  const rows = cases.map((entry) => {
    const p = entry.primary;
    const ownerTag = p.distinctOwners === 1 ? ' (1 shared owner)' : '';
    return `| \`${entry.caseKey}\` (\`${entry.target}\`) | ${fmtMetric(p.relateConfirmed.precision)} / ${fmtMetric(p.relateConfirmed.recall)} | ${fmtMetric(p.keywordSearch.precision)} / ${fmtMetric(p.keywordSearch.recall)} (FN: ${fmtSet(p.keywordSearch.falseNegatives)}; FP: ${fmtSet(p.keywordSearch.falsePositives)}) | ${fmtMetric(p.sameOwner.precision)} / ${fmtMetric(p.sameOwner.recall)}${ownerTag} (FN: ${fmtSet(p.sameOwner.falseNegatives)}; FP: ${fmtSet(p.sameOwner.falsePositives)}) |`;
  });
  const markdownTable = [
    '| Case (target) | Relate confirmed (P / R) | Keyword search baseline (P / R, misses & false positives) | Same-owner baseline (P / R, misses & false positives) |',
    '| --- | :---: | --- | --- |',
    ...rows,
    `| **Micro-average (${cases.length} cases)** | **${fmtMetric(aggregate.relateConfirmed.precision)} / ${fmtMetric(aggregate.relateConfirmed.recall)}** (${aggregate.relateConfirmed.falseNegatives} FN, ${aggregate.relateConfirmed.falsePositives} FP) | **${fmtMetric(aggregate.keywordSearch.precision)} / ${fmtMetric(aggregate.keywordSearch.recall)}** (${aggregate.keywordSearch.falseNegatives} FN, ${aggregate.keywordSearch.falsePositives} FP) | **${fmtMetric(aggregate.sameOwner.precision)} / ${fmtMetric(aggregate.sameOwner.recall)}** (${aggregate.sameOwner.falseNegatives} FN, ${aggregate.sameOwner.falsePositives} FP) |`,
  ];
  return {
    scopeNote:
      'Deterministic comparison on the 4 evaluation fixtures (including the 80-document OpenTelemetry Specification corpus with 14 SIG owners) plus the built-in synthetic inventory sample. Three smaller fixtures share one maintainer owner; keyword search matches non-stopword target-title terms against candidate titles and bodies. Not an independent human user study or real-team time-saving measurement.',
    cases,
    aggregate,
    markdownTable,
  };
}

// The expected paths are explicitly curated in the fixture, never computed by a second traversal.
export function scoreImpact(
  result: ImpactResult,
  query: QueryCase,
  ids: IdentityMap,
  fixture: EvaluationCase = evaluationCase,
) {
  const keyById = new Map(Object.entries(ids.items).map(([key, id]) => [id, key]));
  const key = (id: string) => keyById.get(id) ?? `unknown:${id}`;
  const expected = [...new Set(query.paths.map((p) => p[0]))];
  const actual = result.impacts.map((i) => key(i.item.id));
  const uniqueActual = [...new Set(actual)];
  const falsePositives = uniqueActual.filter((id) => !expected.includes(id));
  const falseNegatives = expected.filter((id) => !actual.includes(id));
  const truePositives = uniqueActual.filter((id) => expected.includes(id)).length;
  const failures: string[] = [];
  const fail = (condition: boolean, message: string) => {
    if (!condition) failures.push(message);
  };
  fail(key(result.target.id) === query.target, 'Wrong target');
  fail(!result.limited && result.warnings.length === 0, 'Incomplete traversal or warnings');
  fail(actual.length === uniqueActual.length, 'Duplicate impacted items');
  fail(equalSet(actual, expected), 'Impact set mismatch');
  fail(
    query.excluded.every((id) => result.excluded.some((i) => key(i.id) === id)),
    'Missing excluded item',
  );
  fail(
    result.excluded.every((i) => !expected.includes(key(i.id)) && key(i.id) !== query.target),
    'Invalid excluded item',
  );
  const paths: string[] = [];
  const evidenceChecks = new Map<string, boolean>();
  for (const impact of result.impacts) {
    const expectedDepths = query.paths
      .filter((p) => p[0] === key(impact.item.id))
      .map((p) => p.length - 1);
    fail(impact.depth === Math.min(...expectedDepths), `Wrong depth: ${key(impact.item.id)}`);
    fail(impact.evidenceComplete, `Incomplete evidence: ${key(impact.item.id)}`);
    for (const path of impact.paths) {
      paths.push(path.nodes.map((n) => key(n.id)).join('>'));
      fail(
        path.nodes[0]?.id === impact.item.id && path.edges.length === path.nodes.length - 1,
        'Malformed path',
      );
      for (const [index, edge] of path.edges.entries()) {
        const edgeKey = `${key(edge.from)}>${key(edge.to)}`;
        const gold = fixture.relations.find(
          (r) => r.from === key(edge.from) && r.to === key(edge.to) && r.status === 'confirmed',
        );
        const source = fixture.sources.find((s) => s.key === gold?.evidence.source);
        const e = edge.evidence;
        const valid =
          !!gold &&
          !!source &&
          !!e &&
          edge.status === 'confirmed' &&
          edge.from === path.nodes[index]?.id &&
          edge.to === path.nodes[index + 1]?.id &&
          e.id === edge.evidenceId &&
          e.sourceId === ids.sources[source.key] &&
          e.source.id === e.sourceId &&
          e.source.version === '1' &&
          e.source.text === source.text &&
          e.source.hash === source.hash &&
          digest(e.source.text) === e.source.hash &&
          e.quote === gold.evidence.quote &&
          e.start === source.text.indexOf(gold.evidence.quote) &&
          e.end === e.start + e.quote.length &&
          e.source.text.slice(e.start, e.end) === e.quote;
        evidenceChecks.set(edgeKey, (evidenceChecks.get(edgeKey) ?? true) && valid);
        fail(valid, `Invalid evidence or edge: ${edgeKey}`);
      }
    }
  }
  const expectedPaths = query.paths.map((p) => p.join('>'));
  fail(equalSet(paths, expectedPaths), 'Path set mismatch');
  const expectedEdges = new Set(
    query.paths.flatMap((p) => p.slice(0, -1).map((from, i) => `${from}>${p[i + 1]}`)),
  );
  fail(equalSet([...evidenceChecks.keys()], [...expectedEdges]), 'Evidence coverage mismatch');
  return {
    target: query.target,
    passed: failures.length === 0,
    expected,
    actual: uniqueActual.sort(),
    falsePositives,
    falseNegatives,
    precision: uniqueActual.length ? truePositives / uniqueActual.length : null,
    recall: expected.length ? truePositives / expected.length : null,
    pathsMatched: new Set(paths.filter((p) => expectedPaths.includes(p))).size,
    expectedPaths: expectedPaths.length,
    validEvidence: [...evidenceChecks.values()].filter(Boolean).length,
    expectedEvidence: expectedEdges.size,
    failures: [...new Set(failures)],
  };
}
