import type { ReadOnlyCypherResult } from './types.js';

export interface DriverNodeValue {
  kind: 'node';
  elementId?: string;
  id?: number | bigint;
  labels: string[];
  properties: Record<string, unknown>;
}

export interface DriverRelationshipValue {
  kind: 'relationship';
  elementId?: string;
  id?: number | bigint;
  type: string;
  properties: Record<string, unknown>;
}

export type DriverPathValue = Array<DriverNodeValue | DriverRelationshipValue>;

export interface DriverQuerySummary {
  elapsedMs: number;
  parseMs: number;
  planMs: number;
  executeMs: number;
}

export interface DriverQueryGraph {
  nodes: DriverNodeValue[];
  relationships: DriverRelationshipValue[];
}

export interface DriverQueryResult {
  columns: string[];
  rows: Array<Record<string, unknown>>;
  consume(): DriverQuerySummary;
  graph(): DriverQueryGraph;
}

export interface RelateDriver {
  readonly engineName: string;
  readonly engineVersion: string;
  readonly path: string;
  readonly readOnly: boolean;
  storageMode(): string;
  query(cypher: string, params?: Record<string, unknown>): DriverQueryResult;
  queryReadOnly(
    cypher: string,
    params?: Record<string, unknown>,
    maxRows?: number,
  ): ReadOnlyCypherResult;
  begin(): void;
  commit(): void;
  rollback(): void;
  checkpoint(): void;
}

const WRITE_CLAUSE_RX =
  /\b(CREATE|MERGE|DELETE|DETACH|SET|REMOVE|DROP|FOREACH|LOAD\s+CSV|ALTER|GRANT|DENY|REVOKE)\b/i;

export function assertSafeReadOnlyCypher(cypher: string): string {
  const trimmed = cypher.trim();
  if (!trimmed) throw new Error('Enter a Cypher query to execute.');
  if (trimmed.length > 4000) throw new Error('Cypher query exceeds the 4,000-character limit.');
  if (trimmed.includes(';'))
    throw new Error('Only a single read-only Cypher statement is allowed.');
  if (WRITE_CLAUSE_RX.test(trimmed))
    throw new Error('Only read-only Cypher queries are allowed in the live query console.');
  return trimmed;
}

export function sanitizeCypherCell(value: unknown, depth = 0): unknown {
  if (depth > 8) return '[nested]';
  if (value === null || value === undefined) return value;
  if (typeof value === 'bigint')
    return Number.isSafeInteger(Number(value)) ? Number(value) : String(value);
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => sanitizeCypherCell(v, depth + 1));
  const record = value as Record<string, unknown>;
  if (record.kind === 'node') {
    return {
      kind: 'node',
      labels: record.labels,
      properties: sanitizeCypherCell(record.properties, depth + 1),
    };
  }
  if (record.kind === 'relationship') {
    return {
      kind: 'relationship',
      type: record.type,
      properties: sanitizeCypherCell(record.properties, depth + 1),
    };
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(record)) {
    out[k] = sanitizeCypherCell(v, depth + 1);
  }
  return out;
}
