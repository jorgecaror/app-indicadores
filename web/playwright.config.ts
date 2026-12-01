import { defineConfig, devices } from '@playwright/test'

// E2E contra Supabase local (npm run db:start && npm run db:reset desde la raíz).
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false, // comparten Mailpit y datos del seed
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'es-CL',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // --mode e2e carga .env.e2e.local (Supabase local) sobre .env.local
    command: 'npm run dev -- --port 5173 --strictPort --mode e2e',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
