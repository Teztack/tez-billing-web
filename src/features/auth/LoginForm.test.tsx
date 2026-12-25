import { describe, expect, test } from "bun:test";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithQuery } from "@/tests/render";
import { LoginForm } from "./LoginForm";

function fill(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("LoginForm", () => {
  test("wrong password shows an accessible error and stays on the page", async () => {
    window.location.assign("/login");
    renderWithQuery(<LoginForm redirectTo={null} />);
    fill("owner@acme.test", "nope");
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Wrong email or password"));
    expect(window.location.pathname).toBe("/login");
  });

  test("success goes to the billing counter; off-site redirects are ignored", async () => {
    renderWithQuery(<LoginForm redirectTo="//evil.example/x" />);
    fill("owner@acme.test", "password-1234");
    await waitFor(() => expect(window.location.pathname).toBe("/dashboard"));
    expect(window.location.host).toBe("acme.localhost:3000");
  });
});
