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

// Motion: jump to the end of every animation (happy-dom's Web Animations reject when cancelled)
const { MotionGlobalConfig } = await import("motion/react");
MotionGlobalConfig.skipAnimations = true;

const { afterAll, afterEach, mock } = await import("bun:test");

// Next's router hooks outside a Next app: the URL is happy-dom's location, replace/push move it
const navigation = await import("next/navigation");
const go = (url: string) => window.history.replaceState(null, "", url);
const router = { push: go, replace: go, back: () => undefined, forward: () => undefined, refresh: () => undefined, prefetch: () => undefined };
await mock.module("next/navigation", () => ({
  ...navigation,
  useRouter: () => router,
  usePathname: () => window.location.pathname,
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const { cleanup } = await import("@testing-library/react");
const { server } = await import("./msw");

// Listen now (not in beforeAll): the preload runs before any test file imports fetch users
server.listen({ onUnhandledRequest: "error" });
afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  window.localStorage.clear();
  server.resetHandlers();
});
afterAll(() => server.close());
