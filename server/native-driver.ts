import { Database, type ParamValue } from '@relate/relate';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import {
  assertSafeReadOnlyCypher,
  sanitizeCypherCell,
  type DriverNodeValue,
  type DriverQueryResult,
  type DriverRelationshipValue,
  type RelateDriver,
} from '../shared/relate-driver.js';
import type { ReadOnlyCypherResult } from '../shared/types.js';
import { AppError } from './errors.js';

const roundMs = (value: number) => Math.round(value * 1000) / 1000;

export class NativeRelateDriver implements RelateDriver {
  readonly engineName = 'Relate';
  readonly engineVersion = '1.0.1';
  readonly db: Database;
  readonly conn: ReturnType<Database['connect']>;
  readonly readOnly: boolean;

  constructor(
    readonly path: string,
    options?: { readOnly?: boolean },
  ) {
    this.readOnly = !!options?.readOnly;
    if (path !== ':memory:' && !this.readOnly) mkdirSync(dirname(path), { recursive: true });
    this.db = this.readOnly ? Database.open(path, { readOnly: true }) : Database.open(path);
    this.conn = this.db.connect();
  }

  storageMode(): string {
    if (this.path === ':memory:') return 'In-memory';
    if (this.path.endsWith('.rl')) return 'Single-file (.rl)';
    return 'Directory · WAL + Parquet checkpoint';
  }

  query(cypher: string, params: Record<string, unknown> = {}): DriverQueryResult {
    const res = this.conn.query(cypher, params as Record<string, ParamValue>);
    return {
      columns: res.columns,
      rows: res.rows,
      consume() {
        const s = res.consume();
        return {
          elapsedMs: s.elapsedMs,
          parseMs: s.parseMs,
          planMs: s.planMs,
          executeMs: s.executeMs,
        };
      },
      graph() {
        const g = res.graph();
        return {
          nodes: g.nodes as unknown as DriverNodeValue[],
          relationships: g.relationships as unknown as DriverRelationshipValue[],
        };
      },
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
    // Double-check with Relate's own planner before executing.
    let explained: ReturnType<typeof this.conn.query>;
    try {
      explained = this.conn.query(`EXPLAIN ${cleaned}`, params as Record<string, ParamValue>);
    } catch (error) {
      throw new AppError(400, 'CYPHER_ERROR', (error as Error).message);
    }
    if (explained.queryType !== 'r') {
      throw new AppError(
        403,
        'READ_ONLY_CYPHER',
        'Only read-only Cypher queries (queryType = "r") are permitted.',
      );
    }
    let result: ReturnType<typeof this.conn.query>;
    try {
      result = this.conn.query(cleaned, params as Record<string, ParamValue>);
    } catch (error) {
      throw new AppError(400, 'CYPHER_ERROR', (error as Error).message);
    }
    const summary = result.consume();
    const truncated = result.rows.length > bound;
    const rows = result.rows
      .slice(0, bound)
      .map((row) => sanitizeCypherCell(row) as Record<string, unknown>);
    return {
      columns: result.columns,
      rows,
      elapsedMs: roundMs(summary.elapsedMs),
      parseMs: roundMs(summary.parseMs),
      planMs: roundMs(summary.planMs),
      executeMs: roundMs(summary.executeMs),
      engine: this.engineName,
      version: this.engineVersion,
      truncated,
    };
  }

  begin(): void {
    this.conn.begin();
  }
  commit(): void {
    this.conn.commit();
  }
  rollback(): void {
    this.conn.rollback();
  }
  checkpoint(): void {
    this.db.checkpoint();
  }
}
