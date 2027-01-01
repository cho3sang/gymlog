import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:3100";

export default defineConfig({
  testDir: "tests/e2e",
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    ...devices["Pixel 7"],
    baseURL,
    timezoneId: "America/Toronto",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run start -- --port 3100",
    url: baseURL,
    // The server runs in UTC, as it does in production.
    env: { TZ: "UTC", AUTH_TRUST_HOST: "true" },
    reuseExistingServer: !process.env.CI,
  },
});
