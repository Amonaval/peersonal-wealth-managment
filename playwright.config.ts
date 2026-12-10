import { defineConfig } from "@playwright/test";

// Uses the locally installed Microsoft Edge (no browser download). Set PW_CHANNEL=chrome or unset for bundled Chromium.
const channel = process.env.PW_CHANNEL === "chromium" ? undefined : process.env.PW_CHANNEL ?? "msedge";

export default defineConfig({
  testDir: "apps/web/e2e",
  timeout: 60_000,
  retries: 0,
  use: { baseURL: "http://localhost:4173", serviceWorkers: "allow", channel },
  webServer: { command: "pnpm --filter @wealth/web build && pnpm --filter @wealth/web preview", url: "http://localhost:4173", reuseExistingServer: true, timeout: 180_000 },
});
