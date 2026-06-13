import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: [
      'packages/**/__tests__/**/*.test.ts',
      'services/**/__tests__/**/*.test.ts',
    ],
    exclude: ['**/node_modules/**', '**/dist/**'],
    coverage: {
      provider: 'v8',
      include: [
        'packages/utils/src/**',
        'packages/prompts/src/**',
        'packages/config/src/**',
        'packages/db/src/**',
        'services/api/src/**',
        'services/ingestion-worker/src/**',
        'services/insight-worker/src/**',
      ],
      exclude: ['**/__tests__/**', '**/index.ts'],
    },
    alias: {
      '@knowledge-os-varun/utils': resolve(__dirname, 'packages/utils/src'),
      '@knowledge-os-varun/config': resolve(__dirname, 'packages/config/src'),
      '@knowledge-os-varun/types': resolve(__dirname, 'packages/types/src'),
      '@knowledge-os-varun/db': resolve(__dirname, 'packages/db/src'),
      '@knowledge-os-varun/prompts': resolve(__dirname, 'packages/prompts/src'),
    },
  },
});
