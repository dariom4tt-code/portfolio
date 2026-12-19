import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Sito statico: l'output in dist/ viene servito da Cloudflare Workers (vedi wrangler.jsonc).
// La scrivania 3D (three.js) è un chunk separato caricato dopo la prima pagina: limite alzato a 700 kB.
export default defineConfig({
  plugins: [react()],
  publicDir: 'public',
  build: { outDir: 'dist', emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 700 },
});
