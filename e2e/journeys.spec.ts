import { expect, test, type Page } from "@playwright/test";

/* Critical journeys. Keep them few and stable: each one is a promise to users. */

async function signIn(page: Page) {
  await page.getByLabel("Email").fill("owner@acme.test");
  await page.getByLabel("Password").fill("password-1234");
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("signed-out visitors are sent to sign in, then land on the billing counter", async ({ page }) => {
  await page.goto("/pos");
  await expect(page).toHaveURL(/\/login\?redirect=%2Fpos/);
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "New bill" })).toBeVisible();
});

test("a cashier scans an item, takes cash and gets a GST invoice", async ({ page }) => {
  await page.goto("/pos");
  await signIn(page);
  const scan = page.getByLabel("Scan barcode or search item");
  // The scan box focuses itself once the page is live: a scanner can start right away
  await expect(scan).toBeFocused();
  await scan.fill("2000000000015");
  await scan.press("Enter");
  await expect(page.getByRole("table", { name: "Items on this bill" })).toContainText("Cotton Kurta");
  await scan.fill("2000000000015");
  await scan.press("Enter");
  await expect(page.getByLabel(/Quantity of Cotton Kurta/)).toHaveText("2");
  // The live invoice preview shows the GST totals before anything is saved
  await page.getByRole("button", { name: "Preview invoice" }).click();
  const preview = page.getByRole("dialog", { name: "Invoice preview" });
  await expect(preview).toContainText("₹2,598.00");
  await expect(preview).toContainText("GSTIN 33AAACB1234C1Z5");
  await page.keyboard.press("Escape");
  await expect(preview).toBeHidden();
  // One click: the whole bill in cash, saved and printed
  await page.getByRole("button", { name: "Cash: pay in full and print" }).click();
  await expect(page.getByRole("article", { name: /Invoice ACM\// })).toContainText("TAX INVOICE");
  await expect(page.getByRole("article")).toContainText("GSTIN 33AAACB1234C1Z5");
});

test("a best seller is one tap away, and the F9 key saves and prints", async ({ page }) => {
  await page.goto("/pos");
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "New bill" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("region", { name: "Quick add" })
    .getByRole("button", { name: /^Add Cotton Kurta/ })
    .first()
    .click();
  await expect(page.getByRole("table", { name: "Items on this bill" })).toContainText("Cotton Kurta");
  // Typing shows suggestions without pressing Enter
  const scan = page.getByLabel("Scan barcode or search item");
  await scan.fill("kurta");
  await expect(page.getByRole("list", { name: "Search results" })).toContainText("KRT101-L-NAVY");
  await scan.press("ArrowDown");
  await scan.press("Enter");
  await expect(page.getByRole("table", { name: "Items on this bill" })).toContainText("L");
  await page.getByRole("button", { name: "Split, credit or wallet" }).click();
  await page.getByRole("button", { name: "Fill" }).first().click();
  await page.keyboard.press("F9");
  await expect(page.getByRole("article", { name: /Invoice ACM\// })).toContainText("TAX INVOICE");
});

test("a customer exchanges a kurta: return to a credit note, then use it at billing", async ({ page }) => {
  await page.goto("/returns");
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Returns and exchanges" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.locator("header").getByRole("button", { name: "New return" }).click();
  const find = page.getByLabel("Invoice number or customer phone");
  await find.fill("ACM/26-27/000099");
  // An Enter pressed before the page is interactive is lost: press again until the bill opens (searching is idempotent)
  await expect(async () => {
    await find.press("Enter");
    await expect(page.getByLabel(/Pieces of Cotton Kurta/)).toBeVisible({ timeout: 2000 });
  }).toPass();
  await page.getByLabel(/Pieces of Cotton Kurta/).selectOption("1");
  await page.getByRole("group", { name: "Give back as" }).getByText("Credit note (exchange)").click();
  await expect(page.getByText(/To give back/)).toContainText("₹1,299.00");
  await page.getByRole("button", { name: "Record return" }).click();
  await expect(page.getByRole("article", { name: /Credit note CN\// })).toContainText("CREDIT NOTE");
  await page.getByRole("link", { name: "Use for exchange" }).click();
  await expect(page.getByLabel("Credit note (exchange)")).toHaveValue(/^CN\//);
});

test("a business buyer gets a B2B invoice with the salesperson, and the bill can be duplicated", async ({ page }) => {
  await page.goto("/pos");
  await signIn(page);
  const scan = page.getByLabel("Scan barcode or search item");
  await expect(scan).toBeFocused();
  await scan.fill("2000000000015");
  await scan.press("Enter");
  await page.getByLabel("Phone").fill("9123456780");
  await page.getByRole("button", { name: /Add name, address or GSTIN|Edit details/ }).click();
  const buyer = page.getByRole("dialog", { name: "Customer details" });
  await buyer.getByLabel("GSTIN (business buyers)").fill("33aabcm1234d1z2");
  await buyer.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Salesperson and note" }).click();
  const details = page.getByRole("dialog", { name: "Sale details" });
  const person = details.getByRole("combobox", { name: "Salesperson" });
  await person.click();
  await person.fill("Ravi");
  await person.press("Enter");
  await details.getByLabel("Note on the invoice").fill("Deliver on Monday");
  await details.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("Served by Ravi Kumar")).toBeVisible();
  await page.getByRole("button", { name: "Preview invoice" }).click();
  const preview = page.getByRole("dialog", { name: "Invoice preview" });
  await expect(preview).toContainText("GSTIN 33AABCM1234D1Z2");
  await expect(preview).toContainText("Served by Ravi Kumar");
  await preview.getByRole("button", { name: "Close" }).click();
  // The split payment fields still work: Fill puts the whole amount on UPI
  await page.getByRole("button", { name: "Split, credit or wallet" }).click();
  await page.getByRole("button", { name: "Fill" }).nth(1).click();
  await page.getByRole("button", { name: "Save & print" }).click();
  const invoice = page.getByRole("article", { name: /Invoice ACM\// });
  await expect(invoice).toContainText("GSTIN 33AABCM1234D1Z2");
  await expect(invoice).toContainText("Deliver on Monday");
  await page.getByRole("button", { name: "More actions for this bill" }).click();
  await page.getByRole("menuitem", { name: "Duplicate bill" }).click();
  await expect(page.getByRole("status").filter({ hasText: "A copy of ACM/" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Items on this bill" })).toContainText("Cotton Kurta");
  await expect(page.getByText("GSTIN 33AABCM1234D1Z2")).toBeVisible();
});

test("a customer pays back part of their credit", async ({ page }) => {
  await page.goto("/customers");
  await signIn(page);
  await page.getByRole("button", { name: "Owe money" }).click();
  await expect(page).toHaveURL(/show=due/);
  await page.getByRole("link", { name: "Priya Raman" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Priya Raman" })).toBeVisible();
  await page.getByRole("button", { name: "Record payment" }).click();
  const pay = page.getByRole("dialog", { name: "Record a payment" });
  await pay.getByRole("button", { name: "UPI" }).click();
  await pay.getByLabel("Amount (₹)").fill("400");
  await pay.getByLabel("Reference (optional)").fill("UPI-7781");
  await pay.getByRole("button", { name: "Record payment" }).click();
  await expect(pay.getByRole("status").filter({ hasText: "Recorded ₹400.00" })).toBeVisible();
  await pay.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("table", { name: "Credit ledger" })).toContainText("UPI-7781");
  await expect(page.getByText("₹600.00").first()).toBeVisible();
});

test("the owner reads the dashboard and downloads the GST summary", async ({ page }) => {
  await page.goto("/reports");
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Reports" })).toBeVisible();
  await expect(page.getByText("Net sales").first()).toBeVisible();
  await expect(page.getByText("₹54,401.00")).toBeVisible();
  await page.getByRole("button", { name: "Last 7 days" }).click();
  await expect(page.getByRole("button", { name: "Last 7 days" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Show as table" }).click();
  await expect(page.getByRole("table", { name: "Sales by day" })).toContainText("₹23,400.00");
  await page.getByRole("button", { name: "Size" }).click();
  await page.getByRole("navigation", { name: "Reports" }).getByRole("link", { name: "GST" }).click();
  const gstCard = page.locator("section").filter({ hasText: "GST by HSN and rate" }).last();
  const download = page.waitForEvent("download");
  await gstCard.getByRole("button", { name: "Download CSV" }).click();
  expect((await download).suggestedFilename()).toMatch(/^gst-\d{4}-\d{2}-\d{2}-to-\d{4}-\d{2}-\d{2}\.csv$/);
});

test("a visitor browses the store's website and asks about an item on WhatsApp", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Acme Fashions" })).toBeVisible();
  await expect(page.getByText("Mon–Sat")).toBeVisible();
  await page.getByRole("link", { name: "Browse the shop" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Shop" })).toBeVisible();
  await page.getByRole("link", { name: /Cotton Kurta/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Cotton Kurta" })).toBeVisible();
  await expect(page.getByText("sold out", { exact: false })).toBeAttached();
  await expect(page.getByRole("link", { name: "Ask about this on WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/919876543210\?text=/);
  await expect(page.getByText("Powered by")).toBeVisible();
});

test("members read the support team's answer and ask a new question", async ({ page }) => {
  await page.goto("/support");
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Help" })).toBeVisible();
  await expect(page.getByText("Notice: Maintenance on Sunday")).toBeVisible();
  await page.getByRole("link", { name: "Export button does nothing" }).click();
  await expect(page.getByText("Fixed in version 2.1. Please try again.")).toBeVisible();
  await page.getByRole("link", { name: "All tickets" }).click();
  await page.getByRole("button", { name: "Ask for help" }).click();
  const ask = page.getByRole("dialog", { name: "Ask for help" });
  await ask.getByLabel("Subject").fill("Invoices are late");
  await ask.getByLabel("What happened?").fill("Since Monday.");
  await ask.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Sent." })).toBeVisible();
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
