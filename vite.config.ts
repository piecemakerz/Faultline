import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const pagesBuild = process.env.RIPPLE_PAGES === '1';

function relativePagesAssets(): Plugin {
  return {
    name: 'faultline-relative-pages-assets',
    enforce: 'post',
    transformIndexHtml(html) {
      return html.replace(/href="\/favicon\.svg"/g, 'href="./favicon.svg"');
    },
    generateBundle(_options, bundle) {
      for (const asset of Object.values(bundle)) {
        if (
          asset.type === 'asset' &&
          asset.fileName.endsWith('.css') &&
          typeof asset.source === 'string'
        ) {
          asset.source = asset.source.replace(/url\((['"]?)\/fonts\//g, 'url($1../fonts/');
        }
      }
    },
  };
}

export default defineConfig({
  base: pagesBuild ? process.env.RIPPLE_PAGES_BASE || './' : '/',
  plugins: pagesBuild ? [react(), relativePagesAssets()] : [react()],
  define: pagesBuild ? { 'import.meta.env.VITE_WASM_WORKBENCH': JSON.stringify('1') } : undefined,
  worker: { format: 'es' },
  build: pagesBuild ? { outDir: 'dist-pages', emptyOutDir: true } : undefined,
  server: { host: '127.0.0.1' },
});
