import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', include: ['test/unit/**/*.test.js', 'test/practice.test.js'], env: { CIRS_MODE: 'client', NODE_ENV: 'test' } } },
      { test: { name: 'integration', include: ['test/*.test.js'], exclude: ['test/practice.test.js'], env: { CIRS_MODE: 'client', NODE_ENV: 'test' }, globalSetup: ['./test/helpers/global-setup.js'], setupFiles: ['./test/helpers/mongo.js'], hookTimeout: 120000, testTimeout: 30000 } }
    ],
    maxWorkers: 2,
    hookTimeout: 120000,
    testTimeout: 30000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js', 'cirsData.js'],
      reporter: ['text', 'html', 'json-summary'],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 80 }
    }
  }
})
