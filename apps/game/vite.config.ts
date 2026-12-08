import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // The Zama SDK's encryption worker is a module worker that loads chunks of its own.
  worker: { format: 'es' },
  build: {
    // Output stays in apps/game/dist: the Vercel project's Root Directory is apps/game, and
    // apps/game/vercel.json's paths are relative to it.
    outDir: 'dist',
    // Pixel art must never be inlined as a resampled data URL.
    assetsInlineLimit: 0,
    // Phaser is one lazy chunk of about 1.3 MB (loaded only by the gameplay screen, PRD §6.5);
    // the default 500 kB warning would fire on every build.
    chunkSizeWarningLimit: 1600,
  },
});
