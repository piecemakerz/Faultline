import { isStaticPreview, staticApi } from './static-preview.js';
import { isWasmWorkbench, wasmApi } from './wasm-client.js';

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  if (isWasmWorkbench()) return wasmApi<T>(url, init);
  if (isStaticPreview()) return staticApi<T>(url, init);
  const response = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  const data = await response.json();
  if (!response.ok)
    throw new ApiError(
      data.error || 'Something went wrong. Please try again.',
      data.code,
      response.status,
    );
  return data as T;
}
export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string | undefined,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
