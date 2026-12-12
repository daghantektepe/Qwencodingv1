import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * OpenScriv — Vite yapılandırması.
 *
 * resolve.extensions: .jsx/.js uzantılı bileşenlerin (Scratchpad, Corkboard,
 * StatusBar vb.) App.tsx içinden sorunsuz çözümlenmesi garanti altına alındı.
 * Test ayarları yalnızca vitest.config.ts içindedir.
 */
export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    extensions: ['.tsx', '.ts', '.jsx', '.js', '.mjs', '.cjs', '.json'],
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  server: {
    port: 5173,
  },
});
