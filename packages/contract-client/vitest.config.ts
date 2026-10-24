import { defineConfig } from 'vitest/config';

// Keep browser-bundle/CSP subprocess checks within the original time limits
// when the monorepo runs its other workspace suites at the same time.
export default defineConfig({ test: { maxWorkers: 2, minWorkers: 1 } });
