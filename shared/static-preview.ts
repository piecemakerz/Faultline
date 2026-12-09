import type {
  ChangeDetail,
  CuratedCaseId,
  EvidenceDetail,
  HistoryEntry,
  ImpactTrace,
  LoadedCaseResponse,
  UpstreamResult,
  Workspace,
  WorkspaceInsights,
} from './types.js';

export interface StaticQuickCase {
  id: string;
  label: string;
  selection: string;
  itemId?: string;
}

export interface StaticPreviewBundle {
  meta: {
    generatedFrom: string;
    readOnly: true;
    defaultSelection: string;
    defaultItemId: string;
    quickCases: StaticQuickCase[];
  };
  workspace: Workspace;
  insights: WorkspaceInsights;
  traces: Record<string, ImpactTrace>;
  whatIfTraces: Record<string, ImpactTrace>;
  upstreams: Record<string, UpstreamResult>;
  evidences: Record<string, EvidenceDetail>;
  changes: Record<string, ChangeDetail>;
  history: HistoryEntry[];
  cases: Partial<Record<CuratedCaseId, LoadedCaseResponse>>;
}
