import { expect, test, type Page } from "@playwright/test";

/* Back-office journeys: buying stock, correcting it, the day's cash, dues, the accountant's reports, import. */

async function signIn(page: Page) {
  await page.getByLabel("Email").fill("owner@acme.test");
  await page.getByLabel("Password").fill("password-1234");
  await page.getByRole("button", { name: "Sign in" }).click();
}

const SCAN = "Scan barcode or search item";
const KURTA_BARCODE = "2000000000015";

/** Scans until the item lands (a press before the page is interactive is lost; scanning again is harmless here). */
async function scan(page: Page, line: RegExp) {
  const box = page.getByLabel(SCAN);
  await expect(async () => {
    await box.fill(KURTA_BARCODE);
    await box.press("Enter");
    await expect(page.getByLabel(line).first()).toBeVisible({ timeout: 2000 });
  }).toPass();
}

test("a manager adds a supplier and enters their bill", async ({ page }) => {
  await page.goto("/suppliers/new");
  await signIn(page);
  // A form filled before the page is interactive is reset when it hydrates: wait for it to settle
  await page.waitForLoadState("networkidle");
  // The old /suppliers/new link opens the dialog on the supplier list
  const add = page.getByRole("dialog", { name: "Add a supplier" });
  await add.getByLabel("Name").fill("Erode Mills");
  await add.getByLabel("Credit terms (days, optional)").fill("30");
  await add.getByRole("button", { name: "Save supplier" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Erode Mills" })).toBeVisible();
  await page.getByRole("link", { name: "New purchase" }).click();
  await expect(page.getByRole("dialog", { name: "New purchase" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Supplier's invoice number").fill("EM-1");
  await scan(page, /Cost per piece of Cotton Kurta/);
  await page.getByLabel(/Cost per piece of Cotton Kurta/).fill("450");
  await page.getByRole("button", { name: "Save purchase" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /^PUR\// })).toBeVisible();
  await expect(page.getByText("₹472.50").first()).toBeVisible();
});

test("the owner writes off a damaged piece and sees what is running low", async ({ page }) => {
  await page.goto("/stock/adjust");
  await signIn(page);
  // The old /stock/adjust link opens the sheet over the stock list
  await expect(page.getByRole("dialog", { name: "Adjust stock" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await scan(page, /Pieces for Cotton Kurta/);
  await page.getByLabel("Note (optional)").fill("Torn in the trial room");
  await page.getByRole("button", { name: "Save adjustment" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Stock adjusted" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Adjust stock" })).toBeHidden();
  await expect(page.getByRole("heading", { level: 1, name: "Stock" })).toBeVisible();
  await expect(page.getByText("Running low")).toBeVisible();
  await expect(page.getByRole("table", { name: "Stock on hand" })).toContainText("KRT101-L-NAVY");
});

test("a cashier records tea money, and the manager closes the day short", async ({ page }) => {
  await page.goto("/expenses");
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Expenses" })).toBeVisible();
  // A form filled before the page is interactive is reset when it hydrates: wait for it to settle
  await page.waitForLoadState("networkidle");
  await page.locator("header").getByRole("button", { name: "Record expense" }).click();
  const expense = page.getByRole("dialog", { name: "Record an expense" });
  await expect(expense.getByRole("button", { name: "Record expense" })).toBeDisabled();
  await expense.getByLabel("Amount (₹)").fill("150");
  await expect(expense.getByRole("button", { name: "Record expense" })).toBeEnabled();
  await expense.getByRole("button", { name: "Record expense" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Recorded Tea & snacks · ₹150.00" })).toBeVisible();
  await page.goto("/day-close");
  await expect(page.getByRole("heading", { level: 1, name: "Day close" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  // Rs 2,000 opening + Rs 5,198 cash sales − Rs 150 tea
  await expect(page.getByText("₹7,048.00").first()).toBeVisible();
  await page.getByRole("button", { name: "Close the day" }).click();
  const closing = page.getByRole("dialog", { name: "Close the day" });
  await closing.getByLabel("Cash counted now (₹)").fill("7000");
  await expect(closing.getByText("Short by ₹48.00")).toBeVisible();
  await expect(closing.getByRole("button", { name: "Close the day" })).toBeEnabled();
  await closing.getByRole("button", { name: "Close the day" }).click();
  await expect(page.getByRole("heading", { name: "Day closed" })).toBeVisible();
  // A phone billing offline synced a cash bill after the close: shown against the day, the close stands
  await expect(page.getByRole("status").filter({ hasText: "reached the store after this" })).toContainText("₹1,299.00 in cash");
});

test("the owner sees who to chase and which supplier bills are overdue", async ({ page }) => {
  await page.goto("/dues");
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Dues" })).toBeVisible();
  await expect(page.getByText("Customers owe you", { exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: /Customers who owe/ })).toContainText("Owed for 45 days");
  await page.getByRole("link", { name: "Bills to pay" }).click();
  await expect(page.getByRole("table", { name: /Unpaid supplier bills/ })).toContainText("12 days overdue");
});

test("the accountant downloads the GSTR-3B summary", async ({ page }) => {
  await page.goto("/reports?tab=filing");
  await signIn(page);
  await expect(page.getByRole("heading", { name: "For your accountant" })).toBeVisible();
  const card = page.locator("section").filter({ hasText: "GSTR-3B summary" }).last();
  // A click before the page is interactive is lost: click until the GSTR-3B card shows
  await expect(async () => {
    await page.getByRole("button", { name: "GSTR-3B" }).click();
    await expect(card).toContainText("₹795.26", { timeout: 2000 });
  }).toPass();
  const download = page.waitForEvent("download");
  await card.getByRole("button", { name: "Download CSV" }).click();
  expect((await download).suggestedFilename()).toMatch(/^gstr-3b-\d{4}-\d{2}-\d{2}-to-\d{4}-\d{2}-\d{2}\.csv$/);
});

test("items and opening stock come in from a spreadsheet", async ({ page }) => {
  await page.goto("/catalog/import");
  await signIn(page);
  // The old /catalog/import link opens the sheet over the catalog
  await expect(page.getByRole("dialog", { name: "Import items" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  const csv = "Code,Name,HSN,MRP,Price,Qty\r\nLS1,Linen shirt,6205,1299,999,4\r\nLS1,Linen shirt,6205,1299,999,2\r\n";
  await page.getByLabel("Spreadsheet saved as CSV").setInputFiles({ name: "items.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await expect(page.getByText("items.csv: 2 rows ready to check.")).toBeVisible();
  await page.getByRole("button", { name: "Check file" }).click();
  await expect(page.getByText("Ready: 1 new styles, 2 sizes/colours, 6 pieces of opening stock.")).toBeVisible();
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Imported 1 new styles" })).toBeVisible();
});
