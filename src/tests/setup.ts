/*
  Unit-test preload: a DOM (happy-dom), the MSW mock API on every fetch, and
  testing-library cleanup between tests. No network ever leaves the process.
*/
import { GlobalRegistrator } from "@happy-dom/global-registrator";

// happy-dom brings its own fetch/Request/Response, which MSW can't intercept: keep the runtime's Fetch API
const FETCH_API = ["fetch", "Request", "Response", "Headers", "AbortController", "AbortSignal", "ReadableStream", "Blob"] as const;
const native = Object.fromEntries(FETCH_API.map((name) => [name, globalThis[name]]));
GlobalRegistrator.register({ url: "http://acme.localhost:3000" });
Object.assign(globalThis, native);
process.env.NEXT_PUBLIC_APP_URL ??= "http://localhost:3000";

const { afterAll, afterEach } = await import("bun:test");
const { cleanup } = await import("@testing-library/react");
const { server } = await import("./msw");

// Listen now (not in beforeAll): the preload runs before any test file imports fetch users
server.listen({ onUnhandledRequest: "error" });
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
