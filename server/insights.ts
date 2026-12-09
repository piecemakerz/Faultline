import type { CuratedCaseId, LoadedCaseResponse } from '../shared/types.js';
import { caseNames, loadCase } from '../scripts/evaluation/case.js';
import { AppError } from './errors.js';
import type { Ingestion } from './ingestion.js';
import { loadCuratedCaseFixture, readInsights } from './insights-core.js';
import type { RippleStoreCore } from './store-core.js';

export { loadCuratedCaseFixture, readInsights };

export function loadCuratedCase(
  store: RippleStoreCore,
  ingestion: Ingestion,
  rawCaseName: string,
): LoadedCaseResponse {
  if (!caseNames.includes(rawCaseName as CuratedCaseId)) {
    throw new AppError(400, 'UNKNOWN_CASE', `Unknown curated case: ${rawCaseName}`);
  }
  const caseName = rawCaseName as CuratedCaseId;
  const { fixture } = loadCase(caseName);
  return loadCuratedCaseFixture(store, ingestion, caseName, fixture);
}
