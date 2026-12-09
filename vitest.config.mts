import { defineConfig } from 'vitest/config';

// Unit tests for the library's framework-free engine. Directive and
// component behaviour is tested in a real browser by the parity suite.
export default defineConfig({
  test: {
    include: ['projects/ngx-card/src/**/*.spec.ts'],
    environment: 'node',
  },
});
