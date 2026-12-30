import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`        -> dist/         normal site (GitHub Pages, Netlify, any static host)
// `npm run build:single` -> dist-single/  one self-contained index.html
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    publicDir: single ? false : 'public',
    define: { __SINGLE__: JSON.stringify(single) },
    plugins: single ? [viteSingleFile(), { name: 'no-pwa', transformIndexHtml: { order: 'pre', handler: (h) => h.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>/g, '') } }] : [],
    build: { outDir: single ? 'dist-single' : 'dist', chunkSizeWarningLimit: 1200, assetsInlineLimit: single ? 1e8 : 4096 },
  };
});
