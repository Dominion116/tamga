import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Output goes to the repository root's dist/, which is where Vercel looks whether it uses
    // vercel.json or its Vite preset (the Vercel project's Root Directory is the repo root).
    outDir: fileURLToPath(new URL('../../dist', import.meta.url)),
    emptyOutDir: true,
    // Pixel art must never be inlined as a resampled data URL.
    assetsInlineLimit: 0,
  },
});
