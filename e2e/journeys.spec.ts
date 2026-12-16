import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/* Critical journeys. Keep them few and stable: each one is a promise to users. */

test("visitors see the public projects and open one", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
  await page.getByRole("link", { name: "Website" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Website" })).toBeVisible();
  await expect(page).toHaveTitle(/Website/);
});

test("an unknown project is a friendly 404", async ({ page }) => {
  const res = await page.goto("/projects/does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("members sign in and see their projects", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?redirect=%2Fdashboard/);
  await page.getByLabel("Email").fill("owner@acme.test");
  await page.getByLabel("Password").fill("password-1234");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "My projects" })).toBeVisible();
  await expect(page.getByText("Role: lead").first()).toBeVisible();
});

test("a wrong password is explained, not a dead end", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("owner@acme.test");
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Wrong email or password");
});

test("a forgotten password can be reset from the emailed link", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await page.getByLabel("Email").fill("owner@acme.test");
  await page.getByRole("button", { name: "Send the link" }).click();
  await expect(page.getByRole("status")).toContainText("If there is an account");
  // The link in the email (the mock API accepts this token)
  await page.goto("/reset-password?token=mock-reset-token");
  await page.getByLabel("New password", { exact: true }).fill("a-long-new-password");
  await page.getByLabel("Repeat the new password").fill("a-long-new-password");
  await page.getByRole("button", { name: "Save the new password" }).click();
  await expect(page.getByRole("status")).toContainText("signed out on every device");
});

async function signIn(page: Page) {
  await page.getByLabel("Email").fill("owner@acme.test");
  await page.getByLabel("Password").fill("password-1234");
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("members read the support team's answer and ask a new question", async ({ page }) => {
  await page.goto("/support");
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Help" })).toBeVisible();
  await expect(page.getByText("Notice: Maintenance on Sunday")).toBeVisible();
  await page.getByRole("link", { name: "Export button does nothing" }).click();
  await expect(page.getByText("Fixed in version 2.1. Please try again.")).toBeVisible();
  await page.getByRole("link", { name: "All tickets" }).click();
  await page.getByLabel("Subject").fill("Invoices are late");
  await page.getByLabel("What happened?").fill("Since Monday.");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Sent." })).toBeVisible();
});
