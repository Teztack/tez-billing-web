import { describe, expect, test } from "bun:test";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { Device } from "@/api/admin/devices.api";
import { server } from "@/tests/msw";
import { renderWithQuery } from "@/tests/render";
import { DeviceSettings, nextInvoice } from "./DeviceSettings";

const PHONE: Device = {
  id: "dev-1",
  code: "A",
  name: "Counter phone",
  isRevoked: false,
  lastSeenAt: "2026-12-18T10:30:00.000Z",
  createdAt: "2026-12-01T09:00:00.000Z",
  series: { invoicePrefix: "KRMA", financialYear: "26-27", nextSequence: 42 },
};

describe("DeviceSettings", () => {
  test("each phone shows its code and the invoice number it prints next", async () => {
    server.use(http.get("*/api/:slug/admin/devices", () => HttpResponse.json({ data: [PHONE] })));
    renderWithQuery(<DeviceSettings slug="acme" />);
    await waitFor(() => expect(screen.getByText("KRMA/26-27/00042")).toBeTruthy());
    expect(screen.getByText("Counter phone")).toBeTruthy();
    expect(nextInvoice({ ...PHONE, series: { ...PHONE.series, invoicePrefix: "INA", nextSequence: 7 } })).toBe("INA/26-27/000007");
  });

  test("removing asks first, then revokes the phone", async () => {
    let revoked = false;
    server.use(
      http.get("*/api/:slug/admin/devices", () => HttpResponse.json({ data: [{ ...PHONE, isRevoked: revoked }] })),
      http.post("*/api/:slug/admin/devices/:id/revoke", () => {
        revoked = true;
        return HttpResponse.json({ data: { ...PHONE, isRevoked: true } });
      }),
    );
    renderWithQuery(<DeviceSettings slug="acme" />);
    fireEvent.click(await screen.findByRole("button", { name: "Actions for Counter phone" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Remove" }));
    expect(screen.getByRole("dialog", { name: "Remove Counter phone?" }).textContent).toContain("Bills it hasn’t synced yet will be refused");
    expect(revoked).toBe(false);
    fireEvent.click(screen.getAllByRole("button", { name: "Remove" }).at(-1) as HTMLElement);
    await waitFor(() => expect(screen.getByText("Removed")).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: "Actions for Counter phone" }));
    expect(screen.getByRole("menuitem", { name: "Restore" })).toBeTruthy();
  });

  test("no phones yet explains how one is added", async () => {
    server.use(http.get("*/api/:slug/admin/devices", () => HttpResponse.json({ data: [] })));
    renderWithQuery(<DeviceSettings slug="acme" />);
    await waitFor(() => expect(screen.getByText("No phones yet")).toBeTruthy());
  });
});
