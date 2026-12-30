import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/browser',
  workers: 2,
  forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://localhost:4317/', channel: 'chrome' },
  projects: [
    { name: 'computer', use: { viewport: { width: 1280, height: 720 } }, testIgnore: /phone/ },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome' }, testMatch: /phone/ },
  ],
  // Tests use the finished build, not the development version
  webServer: { command: 'npx vite preview --port 4317 --strictPort', url: 'http://localhost:4317/', reuseExistingServer: !process.env.CI },
})
