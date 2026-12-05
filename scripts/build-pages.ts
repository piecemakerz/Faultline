// Build the zero-install static GitHub Pages bundle (dist-pages/) from native Relate 1.0.1.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { writeStaticPreviewBundle } from './export-static-demo.js';

const viteBin = resolve('node_modules/vite/bin/vite.js');
const build = spawnSync(process.execPath, [viteBin, 'build'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    RIPPLE_PAGES: '1',
  },
});
if (build.status !== 0) {
  process.exit(build.status ?? 1);
}
const summary = writeStaticPreviewBundle(resolve('dist-pages/static-demo.json'));
console.log(JSON.stringify(summary, null, 2));
