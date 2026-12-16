import { describe, expect, test } from "bun:test";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "@/tests/msw";
import { renderWithQuery } from "@/tests/render";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

function ask(email: string) {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.click(screen.getByRole("button", { name: "Send the link" }));
}

describe("ForgotPasswordForm", () => {
  test("sends this site's reset page and confirms without saying whether the account exists", async () => {
    let sent: { email?: string; redirectTo?: string } = {};
    server.use(
      http.post("*/api/auth/request-password-reset", async ({ request }) => {
        sent = (await request.json()) as typeof sent;
        return HttpResponse.json({ status: true });
      }),
    );
    renderWithQuery(<ForgotPasswordForm />);
    ask("  someone@example.com ");
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("If there is an account"));
    expect(sent).toEqual({ email: "someone@example.com", redirectTo: `${window.location.origin}/reset-password` });
  });

  test("too many requests is explained", async () => {
    server.use(
      http.post("*/api/auth/request-password-reset", () => HttpResponse.json({ error: { code: "rate_limited", message: "slow down" } }, { status: 429 })),
    );
    renderWithQuery(<ForgotPasswordForm />);
    ask("someone@example.com");
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Too many requests"));
  });
});
