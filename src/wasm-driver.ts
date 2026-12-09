import type { RelateDb } from '@relate/relate-wasm';
import { parseEnvelope } from '@relate/relate-wasm/envelope.js';
import {
  assertSafeReadOnlyCypher,
  sanitizeCypherCell,
  type DriverNodeValue,
  type DriverQueryResult,
  type DriverRelationshipValue,
  type RelateDriver,
} from '../shared/relate-driver.js';
import type { ReadOnlyCypherResult } from '../shared/types.js';
import { AppError } from '../server/errors.js';

const roundMs = (value: number) => Math.round(value * 1000) / 1000;

function extractGraph(rows: Array<Record<string, unknown>>): {
  nodes: DriverNodeValue[];
  relationships: DriverRelationshipValue[];
} {
  const nodes: DriverNodeValue[] = [];
  const relationships: DriverRelationshipValue[] = [];
  const seenNodes = new Set<string>();
  const seenRels = new Set<string>();

  const walk = (value: unknown): void => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
      return;
    }
    const record = value as Record<string, unknown>;
    if (record.kind === 'node') {
      const key = String(record.elementId ?? record.id ?? JSON.stringify(record.properties ?? {}));
      if (!seenNodes.has(key)) {
        seenNodes.add(key);
        nodes.push(record as unknown as DriverNodeValue);
      }
      return;
    }
    if (record.kind === 'relationship') {
      const key = String(record.elementId ?? record.id ?? JSON.stringify(record.properties ?? {}));
      if (!seenRels.has(key)) {
        seenRels.add(key);
        relationships.push(record as unknown as DriverRelationshipValue);
      }
      return;
    }
    for (const child of Object.values(record)) walk(child);
  };

  for (const row of rows) walk(row);
  return { nodes, relationships };
}

function normalizeWireValue(value: unknown): unknown {
  if (typeof value === 'bigint') {
    return Number.isSafeInteger(Number(value)) ? Number(value) : value;
  }
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(normalizeWireValue);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = normalizeWireValue(v);
  }
  return out;
}

export class WasmRelateDriver implements RelateDriver {
  readonly engineName = 'Relate WASM';
  readonly engineVersion = '1.6.0';
  readonly readOnly: boolean;

  constructor(
    private readonly db: RelateDb,
    readonly path = 'browser-wasm://in-memory',
    options?: { readOnly?: boolean; storageLabel?: string },
  ) {
    this.readOnly = !!options?.readOnly;
    this.storageLabel =
      options?.storageLabel ?? 'Browser WebAssembly (in-memory worker · live Cypher)';
  }

  private readonly storageLabel: string;

  storageMode(): string {
    return this.storageLabel;
  }

  query(cypher: string, params: Record<string, unknown> = {}): DriverQueryResult {
    const paramsJson = Object.keys(params).length ? JSON.stringify(params) : null;
    const raw = this.db.execute(cypher, paramsJson);
    const env = parseEnvelope(raw);
    if (env.error !== null) {
      throw new Error(env.error);
    }
    const rows = env.rows.map((row) => normalizeWireValue(row) as Record<string, unknown>);
    const elapsedMs = typeof env.elapsed_ms === 'number' ? env.elapsed_ms : 0;
    const parseMs = typeof env.parse_ms === 'number' ? env.parse_ms : 0;
    const planMs = typeof env.plan_ms === 'number' ? env.plan_ms : 0;
    const executeMs = typeof env.execute_ms === 'number' ? env.execute_ms : 0;
    return {
      columns: env.columns,
      rows,
      consume: () => ({ elapsedMs, parseMs, planMs, executeMs }),
      graph: () => extractGraph(rows),
    };
  }

  queryReadOnly(
    cypher: string,
    params: Record<string, unknown> = {},
    maxRows = 50,
  ): ReadOnlyCypherResult {
    let cleaned: string;
    try {
      cleaned = assertSafeReadOnlyCypher(cypher);
    } catch (error) {
      throw new AppError(400, 'READ_ONLY_CYPHER', (error as Error).message);
    }
    const bound = Math.max(1, Math.min(200, Math.floor(maxRows)));
    const paramsJson = Object.keys(params).length ? JSON.stringify(params) : null;
    // Enforce read-only access inside the Relate WASM 1.6.0 engine itself (ADR-0816).
    const raw = this.db.execute(cleaned, paramsJson, { readOnly: true });
    const env = parseEnvelope(raw);
    if (env.error !== null) {
      const isAccessDenied = /read access mode|not allowed/i.test(env.error);
      throw new AppError(
        isAccessDenied ? 403 : 400,
        isAccessDenied ? 'READ_ONLY_CYPHER' : 'CYPHER_ERROR',
        env.error,
      );
    }
    const truncated = env.rows.length > bound;
    const rows = env.rows
      .slice(0, bound)
      .map((row) => sanitizeCypherCell(normalizeWireValue(row)) as Record<string, unknown>);
    return {
      columns: env.columns,
      rows,
      elapsedMs: roundMs(typeof env.elapsed_ms === 'number' ? env.elapsed_ms : 0),
      parseMs: roundMs(typeof env.parse_ms === 'number' ? env.parse_ms : 0),
      planMs: roundMs(typeof env.plan_ms === 'number' ? env.plan_ms : 0),
      executeMs: roundMs(typeof env.execute_ms === 'number' ? env.execute_ms : 0),
      engine: this.engineName,
      version: this.engineVersion,
      truncated,
    };
  }

  begin(): void {
    this.db.begin();
  }
  commit(): void {
    this.db.commit();
  }
  rollback(): void {
    this.db.rollback();
  }
  checkpoint(): void {
    // Browser in-memory Relate WASM has no separate disk checkpoint.
  }
}
