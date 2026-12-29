import { defineConfig } from '@playwright/test'
const baseURL = process.env.UX_BASE_URL ?? 'http://localhost:5173'
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.pw.ts',
  timeout: 120_000,
  expect: { timeout: 10_000, toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: 'disabled' } },
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['json', { outputFile: 'artifacts/ux/playwright-results.json' }], ['html', { outputFolder: 'artifacts/ux/playwright-report', open: 'never' }]],
  outputDir: 'artifacts/ux/test-results',
  use: { baseURL, channel: 'chrome', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', screenshot: 'only-on-failure', trace: 'retain-on-failure', actionTimeout: 15_000 },
  projects: [[1366,768],[1920,1080],[2560,1440],[3840,2160]].map(([width,height]) => ({name: String(width), use: {viewport:{width,height}}})),
  webServer: { command: 'npm run dev -- --host localhost --port 5173 --strictPort', url: baseURL, reuseExistingServer: true, timeout: 60_000 },
})
