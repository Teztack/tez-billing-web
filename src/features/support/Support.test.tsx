import { describe, expect, test } from "bun:test";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "@/tests/msw";
import { renderWithQuery } from "@/tests/render";
import { SupportCenter } from "./SupportCenter";
import { SupportTicket } from "./SupportTicket";

const TICKETS = /\/api\/[^/]+\/account\/support\/tickets$/;
const TICKET = /\/api\/[^/]+\/account\/support\/tickets\/t-1$/;
const MESSAGES = /\/api\/[^/]+\/account\/support\/tickets\/t-1\/messages$/;
const NEWS = /\/api\/[^/]+\/account\/announcements$/;
const NOW = "2026-01-15T10:00:00.000Z";
const ticket = { id: "t-1", subject: "Export fails", status: "open", createdAt: NOW, updatedAt: NOW };

describe("SupportCenter", () => {
  test("news and tickets, then a new ticket is sent and the form clears", async () => {
    let sent: unknown;
    server.use(
      http.get(NEWS, () => HttpResponse.json({ data: [{ id: "a1", title: "Maintenance", body: "Sunday", level: "warning", publishedAt: NOW }] })),
      http.get(TICKETS, () => HttpResponse.json({ data: [ticket] })),
      http.post(TICKETS, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ data: { ...ticket, id: "t-2" } }, { status: 201 });
      }),
    );
    renderWithQuery(<SupportCenter slug="acme" />);
    await waitFor(() => expect(screen.getByText("Notice: Maintenance")).toBeDefined());
    expect(screen.getByRole("link", { name: "Export fails" }).getAttribute("href")).toBe("/support/t-1");

    fireEvent.click(screen.getByRole("button", { name: "Ask for help" }));
    fireEvent.change(screen.getByLabelText("Subject"), { target: { value: "Login is slow" } });
    fireEvent.change(screen.getByLabelText("What happened?"), { target: { value: "Takes 10 seconds" } });
    // The Send button sits in the dialog footer (form=…), which happy-dom does not follow: submit the form itself
    fireEvent.submit(screen.getByRole("form", { name: "Ask for help" }));
    await waitFor(() => expect(sent).toEqual({ subject: "Login is slow", body: "Takes 10 seconds" }));
    await waitFor(() => expect(document.querySelector("dialog")).toBeNull());
  });

  test("no tickets yet; errors show the request id", async () => {
    server.use(
      http.get(NEWS, () => HttpResponse.json({ data: [] })),
      http.get(TICKETS, () => HttpResponse.json({ data: [] })),
    );
    renderWithQuery(<SupportCenter slug="acme" />);
    await waitFor(() => expect(screen.getByText("No tickets yet")).toBeDefined());

    server.use(http.get(TICKETS, () => HttpResponse.json({ error: { code: "internal", message: "Broken", requestId: "req-7" } }, { status: 500 })));
    renderWithQuery(<SupportCenter slug="other" />);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("req-7"));
  });
});

describe("SupportTicket", () => {
  test("the conversation shows who is support; a reply is sent", async () => {
    let reply: unknown;
    server.use(
      http.get(TICKET, () =>
        HttpResponse.json({
          data: {
            ...ticket,
            messages: [
              { id: "m1", authorName: "Alice", isFromSupport: false, body: "It fails", createdAt: NOW },
              { id: "m2", authorName: "Sam", isFromSupport: true, body: "Fixed", createdAt: NOW },
            ],
          },
        }),
      ),
      http.post(MESSAGES, async ({ request }) => {
        reply = await request.json();
        return HttpResponse.json({ data: { id: "m3", authorName: "Alice", isFromSupport: false, body: "Thanks", createdAt: NOW } }, { status: 201 });
      }),
    );
    renderWithQuery(<SupportTicket slug="acme" id="t-1" />);
    await waitFor(() => expect(screen.getByRole("heading", { name: "Export fails" })).toBeDefined());
    expect(screen.getByText(/Sam \(support\)/)).toBeDefined();
    fireEvent.change(screen.getByLabelText("Add to this ticket"), { target: { value: "Thanks" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(reply).toEqual({ body: "Thanks" }));
  });

  test("an unknown ticket shows the error", async () => {
    server.use(http.get(TICKET, () => HttpResponse.json({ error: { code: "not_found", message: "Ticket not found", requestId: "req-1" } }, { status: 404 })));
    renderWithQuery(<SupportTicket slug="acme" id="t-1" />);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Ticket not found"));
  });
});
