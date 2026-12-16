import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { waitFor } from "@testing-library/react";
import { useQuery } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { listBills } from "@/api/account/billing.api";
import { server } from "@/tests/msw";
import { renderWithQuery } from "@/tests/render";
import { useLiveUpdates } from "./use-live-updates";

/* A screen that shows held bills and listens for changes, like the counter does. */
function HeldBillsProbe({ slug }: { slug: string }) {
  const { data } = useQuery({ queryKey: ["bills", slug, "held"], queryFn: () => listBills(slug, { status: "held" }) });
  useLiveUpdates(slug);
  return <p>{data?.data.length ?? 0} held</p>;
}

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

const BILLS = /\/api\/(?:[^/]+\/)?account\/bills(\?.*)?$/;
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
      http.get(BILLS, () => {
        fetches++;
        return HttpResponse.json({ data: [], page: { page: 1, pageSize: 25, totalCount: 0, totalPages: 0 } });
      }),
    );
    const view = renderWithQuery(<HeldBillsProbe slug="acme" />);
    await waitFor(() => expect(fetches).toBe(1));
    const source = FakeEventSource.last;
    expect(source?.url).toMatch(/\/api\/(acme\/)?account\/events$/);

    source?.emit("change", { type: "bill.hold", targetType: "bill", targetId: "b1", at: "" });
    await waitFor(() => expect(fetches).toBe(2));

    view.unmount();
    expect(source?.isClosed).toBe(true);
  });
});
