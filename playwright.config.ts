import { defineConfig, devices } from "@playwright/test";

const port = 3210;
const baseURL = `http://127.0.0.1:${port}`;

const desktopViewport = { width: 1440, height: 1000 };
const commonUse = {
  baseURL,
  trace: "on-first-retry" as const,
  locale: "es-ES",
  timezoneId: "UTC",
  screenshot: "only-on-failure" as const,
};

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: commonUse,
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: desktopViewport,
        permissions: ["clipboard-read", "clipboard-write"],
      },
      grepInvert: /@mobile/,
    },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        viewport: desktopViewport,
      },
      grep: /@cross/,
      grepInvert: /@mobile/,
    },
    {
      name: "webkit",
      use: {
        ...devices["Desktop Safari"],
        viewport: desktopViewport,
      },
      grep: /@cross/,
      grepInvert: /@mobile/,
    },
    {
      name: "mobile-chromium",
      use: {
        ...devices["Pixel 7"],
        permissions: ["clipboard-read", "clipboard-write"],
      },
      grep: /@mobile/,
    },
  ],
  webServer: {
    command: `npm run build && npm run start -- --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
