import { describe, expect, test } from "bun:test";
import { ApiError, apiPath, request } from "@/lib/api-client";
import { formatDate, formatMoney } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { server } from "@/tests/msw";
import { http, HttpResponse } from "msw";

describe("format", () => {
  test("money from minor units", () => {
    expect(formatMoney(199_900, "USD", "en-US")).toBe("$1,999.00");
    expect(formatMoney(500, "JPY", "en-US")).toBe("¥500");
  });
  test("dates in a given zone", () => {
    expect(formatDate("2026-01-01T02:00:00Z", "en-US", "America/Los_Angeles")).toBe("Dec 31, 2025");
  });
});

describe("seo", () => {
  test("title with site name, canonical URL, trimmed description", () => {
    const meta = pageMetadata({ title: "Projects", description: "x".repeat(200), path: "/projects" }, { name: "Acme", baseUrl: "https://acme.example.com" });
    expect(meta.title).toBe("Projects | Acme");
    expect(meta.alternates?.canonical).toBe("https://acme.example.com/projects");
    expect(String(meta.description).length).toBe(160);
  });
});

describe("api client", () => {
  test("builds zone paths", () => {
    expect(apiPath("acme", "public", "/projects")).toContain("/public/projects");
  });

  test("turns the backend error shape into ApiError with the request id", async () => {
    server.use(
      http.get("http://api.test/boom", () => HttpResponse.json({ error: { code: "not_found", message: "Nope", requestId: "req-123" } }, { status: 404 })),
    );
    const err = await request("/boom", { baseUrl: "http://api.test" }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 404, code: "not_found", requestId: "req-123", message: "Nope" });
  });

  test("non-JSON failures still become ApiError", async () => {
    server.use(http.get("http://api.test/down", () => new HttpResponse(null, { status: 502 })));
    const err = await request("/down", { baseUrl: "http://api.test" }).catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 502, code: "unknown" });
  });
});
