import type { Impact, ImpactPath, ImpactResult, PathEdge, SourceVersion } from './types.js';
import { newerSourceVersion } from './source-freshness.js';

export function edgeNewerSource(
  edge: PathEdge,
  sources: readonly SourceVersion[] = [],
): SourceVersion | undefined {
  if (!edge.evidence) return undefined;
  const pool = edge.evidence.newerSource ? [...sources, edge.evidence.newerSource] : sources;
  return newerSourceVersion(edge.evidence.source, pool);
}

export function pathStaleEdges(
  path: ImpactPath,
  sources: readonly SourceVersion[] = [],
): PathEdge[] {
  return path.edges.filter((edge) => !!edgeNewerSource(edge, sources));
}

export function impactStaleEdges(
  impact: Impact,
  sources: readonly SourceVersion[] = [],
): PathEdge[] {
  const seen = new Map<string, PathEdge>();
  for (const path of impact.paths) {
    for (const edge of path.edges) {
      if (!seen.has(edge.id) && edgeNewerSource(edge, sources)) seen.set(edge.id, edge);
    }
  }
  return [...seen.values()];
}

export function resultStaleEdges(
  result: ImpactResult,
  sources: readonly SourceVersion[] = [],
): PathEdge[] {
  const seen = new Map<string, PathEdge>();
  for (const impact of result.impacts) {
    for (const edge of impactStaleEdges(impact, sources)) {
      if (!seen.has(edge.id)) seen.set(edge.id, edge);
    }
  }
  return [...seen.values()];
}

export function pathHasProposed(path: ImpactPath): boolean {
  return path.edges.some((edge) => edge.status === 'proposed');
}

export function isProposedOnlyImpact(impact: Impact): boolean {
  return impact.paths.length > 0 && impact.paths.every(pathHasProposed);
}

export function proposedOnlyImpacts(result: ImpactResult): Impact[] {
  return result.impacts.filter(isProposedOnlyImpact);
}

export function proposedEdgeCount(result: ImpactResult): number {
  const seen = new Set<string>();
  for (const impact of result.impacts) {
    for (const path of impact.paths) {
      for (const edge of path.edges) {
        if (edge.status === 'proposed') seen.add(edge.id);
      }
    }
  }
  return seen.size;
}
