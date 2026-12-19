import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Sito statico: l'output in dist/ viene servito da Cloudflare Workers (vedi wrangler.jsonc).
export default defineConfig({
  plugins: [react()],
  publicDir: 'public',
  build: { outDir: 'dist', emptyOutDir: true, assetsInlineLimit: 0 },
});
