import type { Database } from '@relate/relate';
import { NativeRelateDriver } from './native-driver.js';
import {
  IMPACT_QUERY,
  MAX_DEPTH,
  MAX_PATHS,
  RippleStoreCore,
  UPSTREAM_QUERY,
  WHAT_IF_IMPACT_QUERY,
} from './store-core.js';

export {
  IMPACT_QUERY,
  MAX_DEPTH,
  MAX_PATHS,
  RippleStoreCore,
  UPSTREAM_QUERY,
  WHAT_IF_IMPACT_QUERY,
};

export class RippleStore extends RippleStoreCore {
  readonly db: Database;
  readonly conn: ReturnType<Database['connect']>;

  constructor(path: string, options?: { readOnly?: boolean }) {
    const native = new NativeRelateDriver(path, options);
    super(native);
    this.db = native.db;
    this.conn = native.conn;
  }
}
