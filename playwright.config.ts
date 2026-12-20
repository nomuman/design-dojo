import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3461";

export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  use: {
    baseURL,
    locale: "ja-JP",
    viewport: { width: 390, height: 844 },
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
  },
  webServer: {
    command: "node scripts/start-local.mjs",
    env: { PORT: "3461" },
    url: baseURL,
  },
});
