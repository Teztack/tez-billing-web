import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MyProjects } from "@/features/dashboard/MyProjects";
import { server } from "@/tests/msw";
import { renderWithQuery } from "@/tests/render";

/* A fake EventSource: the test plays the server's events. */
class FakeEventSource {
  static last: FakeEventSource | null = null;
  readonly listeners = new Map<string, Array<(e: MessageEvent<string>) => void>>();
  isClosed = false;
  constructor(readonly url: string) {
    FakeEventSource.last = this;
  }
  addEventListener(type: string, fn: (e: MessageEvent<string>) => void) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]);
  }
  emit(type: string, data: unknown) {
    for (const fn of this.listeners.get(type) ?? []) fn(new MessageEvent(type, { data: JSON.stringify(data) }));
  }
  close() {
    this.isClosed = true;
  }
}

const MY_PROJECTS = /\/api\/(?:[^/]+\/)?account\/projects$/;
const original = globalThis.EventSource;

beforeEach(() => {
  Object.assign(globalThis, { EventSource: FakeEventSource });
});
afterEach(() => {
  Object.assign(globalThis, { EventSource: original });
});

describe("useLiveUpdates", () => {
  test("a change made elsewhere refetches what's on screen; unmount closes the stream", async () => {
    let fetches = 0;
    server.use(
      http.get(MY_PROJECTS, () => {
        fetches++;
        return HttpResponse.json({ data: [] });
      }),
    );
    const view = renderWithQuery(<MyProjects slug="acme" />);
    await waitFor(() => expect(fetches).toBe(1));
    const source = FakeEventSource.last;
    expect(source?.url).toMatch(/\/api\/(acme\/)?account\/events$/);

    source?.emit("change", { type: "project.update", targetType: "project", targetId: "p1", at: "" });
    await waitFor(() => expect(fetches).toBe(2));

    view.unmount();
    expect(source?.isClosed).toBe(true);
  });
});
