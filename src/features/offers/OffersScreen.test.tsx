import { describe, expect, test } from "bun:test";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { OfferInput } from "@/api/admin/offers.api";
import { server } from "@/tests/msw";
import { renderWithQuery } from "@/tests/render";
import { OffersScreen } from "./OffersScreen";

describe("OffersScreen", () => {
  test("lists offers in words, with their coupon and how often it was used", async () => {
    renderWithQuery(<OffersScreen slug="acme" />);
    await waitFor(() => expect(screen.getByText("Welcome 10%")).toBeTruthy());
    expect(screen.getByText("10% off the bill")).toBeTruthy();
    expect(screen.getByText("WELCOME10")).toBeTruthy();
    expect(screen.getByText("3 used of 100")).toBeTruthy();
    // Stopped offers only when asked
    expect(screen.queryByText("20% off kurtas")).toBeNull();
  });

  test("a new offer is checked, then created", async () => {
    let sent: OfferInput | null = null;
    server.use(
      http.post("*/api/:slug/admin/offers", async ({ request }) => {
        sent = (await request.json()) as OfferInput;
        return HttpResponse.json({ data: { ...sent, id: "o-new", uses: 0, isArchived: false, createdAt: "" } }, { status: 201 });
      }),
    );
    renderWithQuery(<OffersScreen slug="acme" />);
    fireEvent.click(await screen.findByRole("button", { name: "New offer" }));
    fireEvent.click(screen.getByRole("button", { name: "Create offer" }));
    expect(screen.getByText("Give the offer a name customers will recognise")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Diwali kurtas" } });
    fireEvent.change(screen.getByLabelText("Percent off"), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: "Create offer" }));
    await waitFor(() => expect(sent).not.toBeNull());
    expect(sent).toEqual(
      expect.objectContaining({ name: "Diwali kurtas", rule: { kind: "item_discount", discount: { kind: "percent", value: 2000 } }, target: null }),
    );
  });
});
