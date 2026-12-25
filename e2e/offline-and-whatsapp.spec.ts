import { expect, test, type Page } from "@playwright/test";

/*
  Phones that bill offline (Settings → Devices, bills flagged for review) and sending a bill on WhatsApp.
  The mock API has one phone (code A) and one bill it issued offline with a discount past the cashier's limit.
*/

async function signIn(page: Page) {
  await page.getByLabel("Email").fill("owner@acme.test");
  await page.getByLabel("Password").fill("password-1234");
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("the owner renames a phone, removes it, and restores it", async ({ page }) => {
  await page.goto("/settings?tab=devices");
  await signIn(page);
  const devices = page.getByRole("table", { name: "Billing devices" });
  await expect(devices).toContainText("ACMA/26-27/00042");
  await devices.getByRole("button", { name: /^Actions for / }).click();
  await page.getByRole("menuitem", { name: "Rename" }).click();
  const rename = page.getByRole("dialog", { name: /^Rename phone/ });
  await rename.getByLabel("Device name").fill("Front counter");
  await rename.getByRole("button", { name: "Save" }).click();
  await expect(devices).toContainText("Front counter");
  await devices.getByRole("button", { name: "Actions for Front counter" }).click();
  await page.getByRole("menuitem", { name: "Remove" }).click();
  const confirm = page.getByRole("dialog", { name: "Remove Front counter?" });
  await expect(confirm).toContainText("Bills it hasn’t synced yet will be refused");
  await confirm.getByRole("button", { name: "Remove" }).click();
  await expect(devices).toContainText("Removed");
  await devices.getByRole("button", { name: "Actions for Front counter" }).click();
  await page.getByRole("menuitem", { name: "Restore" }).click();
  await expect(devices).not.toContainText("Removed");
});

test("a bill a phone flagged offline is reviewed from the Needs review list", async ({ page }) => {
  await page.goto("/bills?status=review");
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Bills" })).toBeVisible();
  await page.getByRole("link", { name: /ACMA\/26-27\/00041/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "ACMA/26-27/00041" })).toBeVisible();
  await expect(page.getByText("Billed offline: Discount of 20% is over the 10% limit")).toBeVisible();
  await page.getByRole("button", { name: "Mark as reviewed" }).click();
  await expect(page.getByText("Reviewed", { exact: true })).toBeVisible();
  await page.goto("/bills?status=review");
  await expect(page.getByText("Nothing to review")).toBeVisible();
});

test("a bill goes to the customer on WhatsApp and shows how far it got", async ({ page }) => {
  await page.goto("/bills/b-offline-1");
  await signIn(page);
  await page.getByRole("button", { name: "WhatsApp" }).click();
  const card = page.getByRole("dialog", { name: "Send on WhatsApp" });
  await expect(card).toBeVisible();
  await card.getByLabel("Customer's mobile").fill("98765 43210");
  await card.getByRole("button", { name: "Send on WhatsApp" }).click();
  await expect(card.getByRole("table", { name: "WhatsApp sends" })).toContainText("+919876543210");
  await expect(card.getByRole("table", { name: "WhatsApp sends" })).toContainText("Sent");
});
