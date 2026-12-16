/**
 * Lighthouse gate (bun run lighthouse): serves the production build with the mock
 * API, runs Lighthouse CI on tez.config.ts → lighthouse.paths and asserts the
 * scores and Web Vitals from the same file (one definition, laptop and CI).
 * Uses your installed Chrome (CHROME_PATH to pick one).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { writeReport } from "@teztack/standards-check";
import config from "../../tez.config";
import { startApp } from "./e2e-serve";

const PORT = "3198";
const BASE = `http://acme.localhost:${PORT}`;
const START_TIMEOUT_MS = 240_000;
const POLL_MS = 1000;
/**
 * Each page runs several times and the median is judged: one slow sample on a busy CI machine (timing metrics such as
 * Total Blocking Time swing with CPU load) can't fail the gate, a real slowdown still does. Nightly runs more.
 */
const RUNS = 3;
const FULL_RUNS = 5;
const median = { aggregationMethod: "median" } as const;
const L = config.lighthouse;
const pct = (n: number) => n / 100;

const lhci = {
  ci: {
    collect: {
      url: L.paths.map((p) => `${BASE}${p}`),
      numberOfRuns: process.env.LIGHTHOUSE_FULL ? FULL_RUNS : RUNS,
      settings: { preset: "desktop", chromeFlags: "--headless=new --no-sandbox" },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: pct(L.performance), ...median }],
        "categories:accessibility": ["error", { minScore: pct(L.accessibility), ...median }],
        "categories:best-practices": ["error", { minScore: pct(L.bestPractices), ...median }],
        "categories:seo": ["error", { minScore: pct(L.seo), ...median }],
        "largest-contentful-paint": ["error", { maxNumericValue: L.lcpMs, ...median }],
        "cumulative-layout-shift": ["error", { maxNumericValue: L.cls, ...median }],
        "total-blocking-time": ["error", { maxNumericValue: L.tbtMs, ...median }],
      },
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci" },
  },
};
mkdirSync(".tez", { recursive: true });
writeFileSync(".tez/lighthouserc.json", JSON.stringify(lhci, null, 2));

const MOCK_PORT = 4198;
const app = startApp(PORT, MOCK_PORT);
try {
  const started = Date.now();
  while (
    !(await fetch(`http://127.0.0.1:${PORT}/robots.txt`)
      .then((r) => r.ok)
      .catch(() => false))
  ) {
    if (Date.now() - started > START_TIMEOUT_MS) throw new Error("app did not start");
    await Bun.sleep(POLL_MS);
  }
  // Async spawn: the mock API runs in this process and must keep answering while Lighthouse runs
  const run = Bun.spawn(["bunx", "lhci", "autorun", "--config=.tez/lighthouserc.json"], { stdout: "inherit", stderr: "inherit" });
  const exitCode = await run.exited;
  const isPass = exitCode === 0;
  const measured = isPass ? `all ${L.paths.length} page(s) within budget` : "budget exceeded (see output above, reports in .lighthouseci/)";
  const threshold = `perf ${L.performance}, a11y ${L.accessibility}, bp ${L.bestPractices}, seo ${L.seo}; LCP ≤ ${L.lcpMs}ms, CLS ≤ ${L.cls}, TBT ≤ ${L.tbtMs}ms`;
  writeReport(process.cwd(), { gate: "lighthouse", status: isPass ? "pass" : "fail", measured, threshold, details: [] });
  process.exitCode = exitCode;
} finally {
  app.stop();
}
