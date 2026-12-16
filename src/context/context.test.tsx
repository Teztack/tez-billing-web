import { describe, expect, test } from "bun:test";
import { render, screen } from "@testing-library/react";
import { useQueryClient } from "@tanstack/react-query";
import { publicEnv, serverEnv } from "@/config/env";
import { Providers } from "./providers";
import { tenantUrl } from "@/config/site";
import { TenantProvider, useTenant } from "./tenant-context";

function HasQueryClient() {
  return <p>{useQueryClient() ? "query client ready" : "missing"}</p>;
}

describe("providers", () => {
  test("children get a React Query client", () => {
    render(
      <Providers>
        <HasQueryClient />
      </Providers>,
    );
    expect(screen.getByText("query client ready")).toBeDefined();
  });
});

function TenantName() {
  return <p>{useTenant().name}</p>;
}

describe("tenant context", () => {
  test("pages inside a tenant read it; outside it's an error", () => {
    render(
      <TenantProvider site={{ id: "t1", slug: "acme", name: "Acme Inc", status: "active", timezone: "UTC" }}>
        <TenantName />
      </TenantProvider>,
    );
    expect(screen.getByText("Acme Inc")).toBeDefined();
    expect(() => render(<TenantName />)).toThrow("outside a tenant page");
  });
});

describe("config", () => {
  test("env defaults and site URLs", () => {
    expect(publicEnv.NEXT_PUBLIC_APP_URL).toStartWith("http");
    // Tests run with a DOM: server-only settings must refuse to load in a browser
    expect(() => serverEnv()).toThrow("server-only");
    expect(tenantUrl("acme")).toContain("acme.");
  });
});
