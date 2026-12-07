import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Pixel art must never be inlined as a resampled data URL.
    assetsInlineLimit: 0,
  },
});
