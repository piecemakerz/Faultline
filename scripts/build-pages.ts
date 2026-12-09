// Build the zero-install interactive Relate WASM 1.6.0 GitHub Pages workbench (dist-pages/).
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { writeCasesFixtureBundle } from './export-cases-bundle.js';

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
const summary = writeCasesFixtureBundle(resolve('dist-pages/cases-bundle.json'));
console.log(JSON.stringify(summary, null, 2));
