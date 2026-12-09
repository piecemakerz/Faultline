/// <reference lib="webworker" />
import init, { RelateDb } from '@relate/relate-wasm';
import wasmUrl from '@relate/relate-wasm/relate_bg.wasm?url';
import { Ingestion } from '../server/ingestion.js';
import { RippleStoreCore } from '../server/store-core.js';
import { WasmRelateDriver } from './wasm-driver.js';
import {
  routeWasmRequest,
  seedWasmShowcase,
  type CasesFixtureBundle,
  type WasmBootstrapMeta,
} from './wasm-router.js';

type WorkerRequest =
  | { id: number; kind: 'init'; casesUrl: string }
  | { id: number; kind: 'reset' }
  | { id: number; kind: 'api'; url: string; method: string; body?: unknown };

let db: RelateDb | null = null;
let store: RippleStoreCore | null = null;
let ingestion: Ingestion | null = null;
let fixtures: CasesFixtureBundle | null = null;
let meta: WasmBootstrapMeta | null = null;
let wasmReady = false;

async function ensureWasmInitialized() {
  if (wasmReady) return;
  await init({ module_or_path: wasmUrl });
  wasmReady = true;
}

function buildFreshInstance(): WasmBootstrapMeta {
  if (!fixtures) throw new Error('Cases bundle not loaded.');
  if (db) {
    try {
      db.free();
    } catch {
      /* ignore */
    }
  }
  db = new RelateDb();
  db.setStatementTimeout(8000);
  const driver = new WasmRelateDriver(db, 'browser-wasm://faultline');
  store = new RippleStoreCore(driver);
  ingestion = new Ingestion(store);
  meta = seedWasmShowcase(store, ingestion, fixtures);
  return meta;
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  try {
    if (req.kind === 'init') {
      await ensureWasmInitialized();
      if (!fixtures) {
        const response = await fetch(req.casesUrl);
        if (!response.ok) {
          throw new Error(`Unable to fetch cases bundle (${response.status}).`);
        }
        fixtures = (await response.json()) as CasesFixtureBundle;
      }
      if (!meta) buildFreshInstance();
      self.postMessage({ id: req.id, ok: true, status: 200, data: meta });
      return;
    }

    if (req.kind === 'reset') {
      await ensureWasmInitialized();
      const nextMeta = buildFreshInstance();
      self.postMessage({ id: req.id, ok: true, status: 200, data: nextMeta });
      return;
    }

    if (req.kind === 'api') {
      if (!store || !ingestion || !fixtures) {
        throw new Error('Relate WASM worker is not initialized yet.');
      }
      const res = routeWasmRequest(store, ingestion, fixtures, req.url, req.method, req.body);
      self.postMessage({
        id: req.id,
        ok: res.status >= 200 && res.status < 300,
        status: res.status,
        data: res.data,
      });
    }
  } catch (error) {
    self.postMessage({
      id: req.id,
      ok: false,
      status: 500,
      data: {
        error: error instanceof Error ? error.message : String(error),
        code: 'WASM_WORKER_ERROR',
      },
    });
  }
};
