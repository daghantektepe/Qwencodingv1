import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    // 'threads' cannot start workers on this machine (Node 24); forks is stable.
    pool: 'forks',
    maxWorkers: 4,
    testTimeout: 20000,
    hookTimeout: 20000,
    setupFiles: ['./tests/setup.ts'],
    css: false,
    include: ['tests/**/*.test.{ts,tsx,js,jsx}'],
    exclude: ['.claude/**', 'node_modules/**', 'dist/**'],
  },
});
