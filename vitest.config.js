import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    environmentOptions: {
      jsdom: { url: 'http://localhost/' },
    },
    include: ['src/**/*.test.{js,jsx}', 'scripts/**/*.test.js'],
    clearMocks: true,
    restoreMocks: true,
  },
});
