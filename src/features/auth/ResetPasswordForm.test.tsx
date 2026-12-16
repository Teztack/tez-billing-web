import { describe, expect, test } from "bun:test";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { RESET_TOKEN } from "@/mocks/data";
import { renderWithQuery } from "@/tests/render";
import { ResetPasswordForm } from "./ResetPasswordForm";

function choose(password: string, confirm = password) {
  fireEvent.change(screen.getByLabelText("New password"), { target: { value: password } });
  fireEvent.change(screen.getByLabelText("Repeat the new password"), { target: { value: confirm } });
  fireEvent.click(screen.getByRole("button", { name: "Save the new password" }));
}

describe("ResetPasswordForm", () => {
  test("a valid link sets the password and asks to sign in again", async () => {
    renderWithQuery(<ResetPasswordForm token={RESET_TOKEN} />);
    choose("a-long-new-password");
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("signed out on every device"));
    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/login");
  });

  test("short or mismatched passwords are caught before sending", () => {
    renderWithQuery(<ResetPasswordForm token={RESET_TOKEN} />);
    choose("short");
    expect(screen.getByText("Use at least 10 characters")).toBeTruthy();
    choose("a-long-new-password", "a-different-password");
    expect(screen.getByText("The two passwords are not the same")).toBeTruthy();
  });

  test("an expired or used link offers a new one", async () => {
    renderWithQuery(<ResetPasswordForm token="used-token" />);
    choose("a-long-new-password");
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("expired or was already used"));
    expect(screen.getByRole("link", { name: "Send a new link" }).getAttribute("href")).toBe("/forgot-password");
  });

  test("a link without a token says so", () => {
    renderWithQuery(<ResetPasswordForm token={null} />);
    expect(screen.getByRole("heading", { name: "This link is incomplete" })).toBeTruthy();
  });
});
