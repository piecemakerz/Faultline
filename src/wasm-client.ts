import type { StaticQuickCase } from '../shared/static-preview.js';
import { ApiError } from './api.js';
import type { WasmBootstrapMeta } from './wasm-router.js';

export function isWasmWorkbench(): boolean {
  return import.meta.env?.VITE_WASM_WORKBENCH === '1';
}

interface PendingCall {
  resolve: (value: { ok: boolean; status: number; data: unknown }) => void;
  reject: (error: Error) => void;
}

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, PendingCall>();
let initPromise: Promise<WasmBootstrapMeta> | null = null;
let cachedMeta: WasmBootstrapMeta | null = null;

function ensureWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./wasm-worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (
    event: MessageEvent<{ id: number; ok: boolean; status: number; data: unknown }>,
  ) => {
    const msg = event.data;
    const call = pending.get(msg.id);
    if (!call) return;
    pending.delete(msg.id);
    call.resolve({ ok: msg.ok, status: msg.status, data: msg.data });
  };
  worker.onerror = (event) => {
    const err = new ApiError(
      event.message || 'Relate WASM worker encountered an error.',
      'WASM_WORKER_ERROR',
      500,
    );
    for (const call of pending.values()) call.reject(err);
    pending.clear();
    worker = null;
    initPromise = null;
  };
  return worker;
}

function sendToWorker(
  payload: Record<string, unknown>,
): Promise<{ ok: boolean; status: number; data: unknown }> {
  const w = ensureWorker();
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    w.postMessage({ id, ...payload });
  });
}

export async function ensureWasmReady(): Promise<WasmBootstrapMeta> {
  if (cachedMeta) return cachedMeta;
  if (!initPromise) {
    const base = import.meta.env?.BASE_URL ?? '/';
    const resolvedBase = new URL(base.endsWith('/') ? base : `${base}/`, window.location.href);
    const casesUrl = new URL('cases-bundle.json', resolvedBase).href;
    initPromise = sendToWorker({ kind: 'init', casesUrl })
      .then((res) => {
        if (!res.ok) {
          const errObj = res.data as { error?: string; code?: string };
          throw new ApiError(
            errObj?.error || 'Failed to boot browser Relate WASM engine.',
            errObj?.code || 'WASM_INIT',
            res.status,
          );
        }
        cachedMeta = res.data as WasmBootstrapMeta;
        return cachedMeta;
      })
      .catch((error) => {
        initPromise = null;
        throw error;
      });
  }
  return initPromise;
}

export function getCachedWasmMeta(): WasmBootstrapMeta | null {
  return cachedMeta;
}

export function getCachedWasmQuickCases(): StaticQuickCase[] {
  return cachedMeta?.quickCases ?? [];
}

export async function resetWasmWorkbench(): Promise<WasmBootstrapMeta> {
  const res = await sendToWorker({ kind: 'reset' });
  if (!res.ok) {
    const errObj = res.data as { error?: string; code?: string };
    throw new ApiError(
      errObj?.error || 'Failed to reset Relate WASM workspace.',
      errObj?.code || 'WASM_RESET',
      res.status,
    );
  }
  cachedMeta = res.data as WasmBootstrapMeta;
  return cachedMeta;
}

export async function wasmApi<T>(url: string, init?: RequestInit): Promise<T> {
  if (init?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  await ensureWasmReady();
  if (init?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const method = (init?.method ?? 'GET').toUpperCase();
  let body: unknown = undefined;
  if (typeof init?.body === 'string' && init.body.length > 0) {
    body = JSON.parse(init.body);
  }
  const res = await sendToWorker({ kind: 'api', url, method, body });
  if (init?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  if (!res.ok) {
    const errObj = res.data as { error?: string; code?: string };
    throw new ApiError(
      errObj?.error || 'Something went wrong. Please try again.',
      errObj?.code,
      res.status,
    );
  }
  return res.data as T;
}
