import { describe, expect, test } from "bun:test";
import { hostTarget, normalizeHost } from "@/lib/tenant-host";

describe("hostTarget", () => {
  test.each([
    ["acme.example.com", { kind: "tenant", slug: "acme" }],
    ["acme.localhost:3000", { kind: "tenant", slug: "acme" }],
    ["example.com", { kind: "root" }],
    ["www.example.com", { kind: "root" }],
    ["a.b.example.com", { kind: "root" }],
    ["acme.com", { kind: "custom", host: "acme.com" }],
    ["127.0.0.1:3000", { kind: "root" }],
    [null, { kind: "root" }],
  ])("%p", (host, expected) => {
    expect(hostTarget(host, "example.com")).toEqual(expected as never);
  });

  test("normalizes case, ports and header lists", () => {
    expect(normalizeHost("ACME.Example.com:443, proxy")).toBe("acme.example.com");
    expect(normalizeHost("[::1]:3000")).toBe("[::1]:3000");
  });
});
