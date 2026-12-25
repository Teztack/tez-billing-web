import { test } from "@playwright/test";
import { expectAccessible } from "@teztack/test-kit/a11y";

/* Accessibility: axe on every page type; fails on serious or critical violations. */

const PAGES = ["/", "/shop", "/shop/KRT-101", "/login", "/forgot-password", "/reset-password?token=mock-reset-token", "/does-not-exist"];

for (const path of PAGES) {
  test(`@a11y ${path} has no serious accessibility problems`, async ({ page }) => {
    await page.goto(path);
    await expectAccessible(page);
  });
}

test("@a11y the reports dashboard has no serious accessibility problems", async ({ page }) => {
  await page.goto("/reports");
  await page.getByLabel("Email").fill("owner@acme.test");
  await page.getByLabel("Password").fill("password-1234");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByText("Net sales").waitFor();
  await expectAccessible(page);
});

test("@a11y the billing counter has no serious accessibility problems", async ({ page }) => {
  await page.goto("/pos");
  await page.getByLabel("Email").fill("owner@acme.test");
  await page.getByLabel("Password").fill("password-1234");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("heading", { level: 1, name: "New bill" }).waitFor();
  await expectAccessible(page);
});

test("@a11y a customer's credit ledger has no serious accessibility problems", async ({ page }) => {
  await page.goto("/customers/c-priya");
  await page.getByLabel("Email").fill("owner@acme.test");
  await page.getByLabel("Password").fill("password-1234");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("heading", { level: 1, name: "Priya Raman" }).waitFor();
  await expectAccessible(page);
});

test("@a11y a form in a dialog has no serious accessibility problems", async ({ page }) => {
  await page.goto("/customers?new=1");
  await page.getByLabel("Email").fill("owner@acme.test");
  await page.getByLabel("Password").fill("password-1234");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("dialog", { name: "Add a customer" }).waitFor();
  await expectAccessible(page);
});
