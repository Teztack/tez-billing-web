/**
 * The app as Playwright and Lighthouse see it: the production build (built once,
 * reused) served by `next start`, talking to the mock API (or to E2E_API_URL, e.g.
 * a backend's `bun run e2e:server`).   E2E_PORT=3199 bun run e2e:serve
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { startMockApi } from "../mocks/server";

const BUILD_ID = ".next/BUILD_ID";
const BUILD_STAMP = ".next/tez-e2e-api-url";

export interface RunningApp {
  stop: () => void;
}

/** Build if needed, then start the mock API and `next start`; stop() ends both (on every OS). */
export function startApp(port: string, mockPort: number): RunningApp {
  const apiUrl = process.env.E2E_API_URL ?? `http://127.0.0.1:${mockPort}`;
  const mock = process.env.E2E_API_URL ? null : startMockApi(mockPort);
  const env = { ...process.env, API_URL: apiUrl, NEXT_PUBLIC_APP_URL: `http://localhost:${port}`, NEXT_TELEMETRY_DISABLED: "1" };
  // The /api rewrite is fixed at build time, so a build made for another API (e.g. `bun run build`
  // against .env) is rebuilt; the stamp records which API this build proxies to.
  // `next build` keeps unknown files in .next, so the stamp names the BUILD_ID it belongs to.
  const stampFor = (buildId: string) => `${buildId}\n${apiUrl}`;
  const buildId = () => (existsSync(BUILD_ID) ? readFileSync(BUILD_ID, "utf8").trim() : null);
  const current = buildId();
  const stamp = existsSync(BUILD_STAMP) ? readFileSync(BUILD_STAMP, "utf8") : null;
  if (current === null || stamp !== stampFor(current) || process.env.E2E_REBUILD) {
    const build = Bun.spawnSync(["bunx", "next", "build"], { env, stdout: "inherit", stderr: "inherit" });
    const built = buildId();
    if (build.exitCode !== 0 || built === null) throw new Error("next build failed");
    writeFileSync(BUILD_STAMP, stampFor(built));
  }
  // Spawn Next's own entry (not `bunx next`): on Windows bunx starts a separate node process that
  // kill() would miss, and that orphan keeps the inherited stderr open so the caller never finishes.
  const next = Bun.spawn(["node", require.resolve("next/dist/bin/next"), "start", "-p", port], { env, stdout: "ignore", stderr: "inherit" });
  return {
    stop: () => {
      killTree(next.pid);
      next.kill();
      void mock?.stop(true);
    },
  };
}

/** Ends a process and its children (Next may start workers). */
function killTree(pid: number): void {
  if (process.platform === "win32") Bun.spawnSync(["taskkill", "/pid", String(pid), "/T", "/F"], { stdout: "ignore", stderr: "ignore" });
}

if (import.meta.main) {
  const app = startApp(process.env.E2E_PORT ?? "3199", Number(process.env.MOCK_API_PORT ?? "4199"));
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => app.stop());
}
