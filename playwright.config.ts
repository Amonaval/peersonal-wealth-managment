import { defineConfig } from "@playwright/test";

// Bundled Chromium by default. PW_CHANNEL can select an installed browser, such as msedge.
const channel = process.env.PW_CHANNEL === "chromium" ? undefined : process.env.PW_CHANNEL;
const slowMo = Number(process.env.PW_SLOW_MO_MS ?? 0);
if (!Number.isSafeInteger(slowMo) || slowMo < 0) {
  throw new Error("PW_SLOW_MO_MS must be a nonnegative number of milliseconds.");
}

export default defineConfig({
  testDir: "apps/web/e2e",
  timeout: 60_000 + slowMo * 250,
  retries: 0,
  use: {
    baseURL: "http://localhost:4173", serviceWorkers: "allow", channel,
    headless: process.env.PW_HEADED !== "1",
    launchOptions: { slowMo },
  },
  webServer: { command: "pnpm --filter @wealth/web build && pnpm --filter @wealth/web preview", url: "http://localhost:4173", reuseExistingServer: true, timeout: 180_000 },
});
