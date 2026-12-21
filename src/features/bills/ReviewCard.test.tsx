import { describe, expect, test } from "bun:test";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { Bill } from "@/api/retail.types";
import { server } from "@/tests/msw";
import { renderWithQuery } from "@/tests/render";
import { ReviewCard } from "./ReviewCard";

const FLAGGED = {
  id: "b-9",
  reviewNote: "Billed offline: Discount of 50% is over the 10% limit",
  isReviewNeeded: true,
  reviewedAt: null,
} as unknown as Bill;

describe("ReviewCard", () => {
  test("a flagged bill says why, and an owner marks it reviewed", async () => {
    let marked = "";
    server.use(
      http.post("*/api/:slug/admin/bills/:id/reviewed", ({ params }) => {
        marked = String(params.id);
        return HttpResponse.json({ data: { ...FLAGGED, isReviewNeeded: false, reviewedAt: "2026-12-21T10:00:00.000Z" } });
      }),
    );
    renderWithQuery(<ReviewCard slug="acme" bill={FLAGGED} canReview />);
    expect(screen.getByText("Needs review")).toBeTruthy();
    expect(screen.getByText(/Discount of 50% is over the 10% limit/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mark as reviewed" }));
    await waitFor(() => expect(marked).toBe("b-9"));
  });

  test("a cashier sees the note but can't mark it", () => {
    renderWithQuery(<ReviewCard slug="acme" bill={FLAGGED} canReview={false} />);
    expect(screen.queryByRole("button", { name: "Mark as reviewed" })).toBeNull();
  });

  test("a bill with nothing to review shows nothing", () => {
    const { container } = renderWithQuery(<ReviewCard slug="acme" bill={{ ...FLAGGED, reviewNote: null, isReviewNeeded: false }} canReview />);
    expect(container.textContent).toBe("");
  });
});
