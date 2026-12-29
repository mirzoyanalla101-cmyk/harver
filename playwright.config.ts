import { defineConfig, devices } from "@playwright/test";

const port = 3200;
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 40_000,
  workers: 1, // the tests share one set of seats
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: { command: "npm run build && npm start", port, env: { PORT: String(port) }, timeout: 120_000, reuseExistingServer: !process.env.CI },
});
