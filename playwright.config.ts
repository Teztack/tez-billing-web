import { defineConfig, devices } from "@playwright/test";
import config from "./tez.config";

/*
  Browser tests:  bun run test:e2e   (journeys)   ·   bun run test:a11y   (axe, @a11y)
  Starts its own server (production build + mock API) on separate ports, so your dev
  server keeps running. Multi-tenant sites are <slug>.localhost (Chromium resolves it).
  Locally your installed Chrome is used (no download); CI uses Playwright's Chromium.
  E2E_API_URL=http://127.0.0.1:4100 runs against a real backend's `bun run e2e:server`.
*/

const PORT = 3199;
const BASE = `http://acme.localhost:${PORT}`;
const isCi = Boolean(process.env.CI);
const ALL = { chromium: devices["Desktop Chrome"], firefox: devices["Desktop Firefox"], webkit: devices["Desktop Safari"], mobile: devices["Pixel 7"] };
const wanted = (process.env.E2E_PROJECTS ?? "chromium").split(",") as Array<keyof typeof ALL>;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCi,
  retries: config.e2e.retries,
  reporter: isCi ? [["list"], ["html", { open: "never" }]] : [["list"]],
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: { baseURL: BASE, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: wanted.map((name) => ({ name, use: { ...ALL[name], ...(name === "chromium" && !isCi ? { channel: process.env.PW_CHANNEL ?? "chrome" } : {}) } })),
  webServer: {
    command: "bun run e2e:serve",
    url: `http://127.0.0.1:${PORT}/robots.txt`,
    timeout: 240_000,
    reuseExistingServer: !isCi,
    env: { E2E_PORT: String(PORT) },
  },
});
