import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative paths, so the page works from any folder of a website
  base: './',
  test: { include: ['tests/unit/**/*.test.ts'] },
})
