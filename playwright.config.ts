import { defineConfig } from "@playwright/test";

// Bundled Chromium by default. PW_CHANNEL can select an installed browser, such as msedge.
const channel = process.env.PW_CHANNEL === "chromium" ? undefined : process.env.PW_CHANNEL;

export default defineConfig({
  testDir: "apps/web/e2e",
  timeout: 60_000,
  retries: 0,
  use: { baseURL: "http://localhost:4173", serviceWorkers: "allow", channel },
  webServer: { command: "pnpm --filter @wealth/web build && pnpm --filter @wealth/web preview", url: "http://localhost:4173", reuseExistingServer: true, timeout: 180_000 },
});
