import { test } from "@playwright/test";
import { expectAccessible } from "@teztack/test-kit/a11y";

/* Accessibility: axe on every page type; fails on serious or critical violations. */

const PROJECT = "p-acme-1";

const PAGES = ["/", `/projects/${PROJECT}`, "/login", "/forgot-password", "/reset-password?token=mock-reset-token", "/does-not-exist"];

for (const path of PAGES) {
  test(`@a11y ${path} has no serious accessibility problems`, async ({ page }) => {
    await page.goto(path);
    await expectAccessible(page);
  });
}
