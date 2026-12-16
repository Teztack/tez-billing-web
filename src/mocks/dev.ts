import { startMockApi } from "./server";

/*
  Work on the UI without the API:   bun run dev:mock
  Starts the mock API and `next dev` pointed at it. Open
  http://acme.localhost:3046 (multi-tenant) or http://localhost:3046.
*/

const mock = startMockApi();
const next = Bun.spawn(["bunx", "next", "dev", "--turbopack", "-p", "3046"], {
  env: { ...process.env, API_URL: `http://127.0.0.1:${mock.port}` },
  stdout: "inherit",
  stderr: "inherit",
});
process.on("SIGINT", () => {
  next.kill();
  void mock.stop();
});
await next.exited;
