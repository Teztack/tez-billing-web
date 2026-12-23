import { describe, expect, test } from "bun:test";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { BillMessage } from "@/api/account/billing.api";
import { server } from "@/tests/msw";
import { renderWithQuery } from "@/tests/render";
import { WhatsAppDialog } from "./WhatsAppDialog";

const SENT: BillMessage = {
  id: "msg-1",
  channel: "whatsapp",
  to: "919876543210",
  status: "delivered",
  error: null,
  isAutomatic: false,
  createdAt: "2026-04-02T10:30:00.000Z",
  updatedAt: "2026-04-02T10:31:00.000Z",
};

describe("WhatsAppDialog", () => {
  test("sends to the customer's mobile and shows how far the message got", async () => {
    let sent: { phone?: string } = {};
    let list: BillMessage[] = [];
    server.use(
      http.get("*/api/:slug/account/bills/:id/messages", () => HttpResponse.json({ data: list })),
      http.post("*/api/:slug/account/bills/:id/whatsapp", async ({ request }) => {
        sent = (await request.json()) as typeof sent;
        list = [SENT];
        return HttpResponse.json({ data: SENT }, { status: 201 });
      }),
    );
    renderWithQuery(<WhatsAppDialog slug="acme" billId="b-1" customerPhone="98765 43210" isOpen onClose={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Send on WhatsApp" }));
    await waitFor(() => expect(screen.getByText("Delivered")).toBeTruthy());
    expect(sent).toEqual({ phone: "98765 43210" });
    expect(screen.getByText("+919876543210")).toBeTruthy();
  });

  test("says when the store's WhatsApp is not set up yet", async () => {
    server.use(
      http.get("*/api/:slug/account/bills/:id/messages", () => HttpResponse.json({ data: [] })),
      http.post("*/api/:slug/account/bills/:id/whatsapp", () =>
        HttpResponse.json({ error: { code: "conflict", message: "WhatsApp is not set up for this store yet", requestId: "r-1" } }, { status: 409 }),
      ),
    );
    renderWithQuery(<WhatsAppDialog slug="acme" billId="b-1" customerPhone="98765 43210" isOpen onClose={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Send on WhatsApp" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("WhatsApp is not set up for this store yet"));
  });

  test("needs a mobile number before sending", () => {
    server.use(http.get("*/api/:slug/account/bills/:id/messages", () => HttpResponse.json({ data: [] })));
    renderWithQuery(<WhatsAppDialog slug="acme" billId="b-1" customerPhone={null} isOpen onClose={() => undefined} />);
    expect(screen.getByRole("button", { name: "Send on WhatsApp" }).hasAttribute("disabled")).toBe(true);
  });
});
