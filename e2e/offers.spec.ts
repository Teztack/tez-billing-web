import { expect, test, type Page } from "@playwright/test";

/* Offers: the owner sets one up; the counter takes a coupon (the mock API knows WELCOME10, 10% off the bill). */

async function signIn(page: Page) {
  await page.getByLabel("Email").fill("owner@acme.test");
  await page.getByLabel("Password").fill("password-1234");
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("the owner creates a buy 2 get 1 offer", async ({ page }) => {
  await page.goto("/offers");
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Offers" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("table", { name: "Offers" })).toContainText("WELCOME10");
  await page.getByRole("button", { name: "New offer" }).click();
  const editor = page.getByRole("dialog", { name: "New offer" });
  await editor.getByLabel("Name").fill("Buy 2 get 1 free");
  await editor.getByLabel("Kind of offer").selectOption("buy_x_get_y");
  await editor.getByRole("button", { name: "Create offer" }).click();
  await expect(editor).toBeHidden();
  await expect(page.getByRole("table", { name: "Offers" })).toContainText("Buy 2 get 1 free");
});

test("a coupon at the counter takes 10% off the bill; a wrong one is refused", async ({ page }) => {
  await page.goto("/pos");
  await signIn(page);
  const scan = page.getByLabel("Scan barcode or search item");
  await expect(scan).toBeFocused();
  await scan.fill("2000000000015");
  await scan.press("Enter");
  await expect(page.getByRole("table", { name: "Items on this bill" })).toContainText("Cotton Kurta");
  await page.getByLabel("Coupon code").fill("NOPE10");
  await page.getByRole("button", { name: "Apply coupon" }).click();
  await expect(page.getByText("Coupon NOPE10 isn't valid, or has ended")).toBeVisible();
  await page.getByLabel("Coupon code").fill("welcome10");
  await page.getByRole("button", { name: "Apply coupon" }).click();
  await expect(page.getByText(/Offer on the bill: Welcome 10%/)).toBeVisible();
  await page.getByRole("button", { name: "Preview invoice" }).click();
  const preview = page.getByRole("dialog", { name: "Invoice preview" });
  await expect(preview).toContainText("Discount (Welcome 10% · coupon WELCOME10)");
  // ₹1,299 less 10% rounded to the rupee
  await expect(preview).toContainText("₹1,169.00");
});
