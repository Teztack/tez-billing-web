import { expect, test, type Page } from "@playwright/test";

/*
  Every link in the sidebar opens its page, and every "add" button opens its dialog (ADR-0004): nothing in the
  menu or a page header is a dead end.
*/

async function signIn(page: Page) {
  await page.getByLabel("Email").fill("owner@acme.test");
  await page.getByLabel("Password").fill("password-1234");
  await page.getByRole("button", { name: "Sign in" }).click();
}

const PAGES: Array<[link: string, heading: string, path: RegExp]> = [
  ["Billing", "New bill", /\/pos$/],
  ["Bills", "Bills", /\/bills$/],
  ["Returns", "Returns and exchanges", /\/returns$/],
  ["Offers", "Offers", /\/offers$/],
  ["Customers", "Customers", /\/customers$/],
  ["Dues", "Dues", /\/dues$/],
  ["Catalog", "Catalog", /\/catalog$/],
  ["Stock", "Stock", /\/stock$/],
  ["Purchases", "Purchases", /\/purchases$/],
  ["Suppliers", "Suppliers", /\/suppliers$/],
  ["Read bills", "Read bills", /\/read-bills$/],
  ["Expenses", "Expenses", /\/expenses$/],
  ["Day close", "Day close", /\/day-close$/],
  ["Reports", "Reports", /\/reports$/],
  ["Help and support", "Help", /\/support$/],
  ["Settings", "Settings", /\/settings$/],
];

test("every sidebar link opens its page, grouped, with the maker's line at the foot", async ({ page }) => {
  await page.goto("/pos");
  await signIn(page);
  const sidebar = page.locator("aside").first();
  for (const group of ["Sell", "Customers", "Stock", "Money"]) await expect(sidebar.getByRole("region", { name: group })).toBeVisible();
  await expect(sidebar.getByText("Powered by")).toBeVisible();
  for (const [link, heading, path] of PAGES) {
    await sidebar.getByRole("link", { name: link, exact: true }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: link, exact: true })).toHaveAttribute("aria-current", "page");
  }
});

const DIALOGS: Array<[path: string, button: string, dialog: string]> = [
  ["/customers", "Add customer", "Add a customer"],
  ["/suppliers", "Add supplier", "Add a supplier"],
  ["/purchases", "New purchase", "New purchase"],
  ["/catalog", "New style", "New style"],
  ["/catalog", "Import items", "Import items"],
  ["/stock", "Adjust stock", "Adjust stock"],
  ["/stock", "Count stock", "Count stock"],
  ["/expenses", "Record expense", "Record an expense"],
  ["/returns", "New return", "New return"],
  ["/offers", "New offer", "New offer"],
  ["/support", "Ask for help", "Ask for help"],
];

test("every add button opens its dialog, and Escape closes it", async ({ page }) => {
  await page.goto("/customers");
  await signIn(page);
  for (const [path, button, dialog] of DIALOGS) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await page.locator("header").getByRole("button", { name: button, exact: true }).click();
    const opened = page.getByRole("dialog", { name: dialog });
    await expect(opened).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(opened).toBeHidden();
  }
});

test("on a phone the menu opens as a sheet and closes when a page is picked", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/pos");
  await signIn(page);
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await menu.getByRole("link", { name: "Customers", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Customers" })).toBeVisible();
  await expect(menu).toBeHidden();
});

test("Home has the day's actions; Ctrl+K finds a customer from anywhere", async ({ page }) => {
  await page.goto("/dashboard");
  await signIn(page);
  await expect(page.getByRole("region", { name: "Quick actions" }).getByRole("link", { name: /New bill/ })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Control+k");
  const search = page.getByRole("dialog", { name: "Search" });
  await search.getByLabel("Search anything").fill("priya");
  await expect(search.getByRole("option", { name: /Priya Raman/ })).toBeVisible();
  await search.getByLabel("Search anything").press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Priya Raman" })).toBeVisible();
});

test("a list's search box suggests records while typing", async ({ page }) => {
  await page.goto("/customers");
  await signIn(page);
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Search customers").fill("pri");
  await page
    .getByRole("list", { name: "Suggestions for search customers" })
    .getByRole("link", { name: /Priya Raman/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Priya Raman" })).toBeVisible();
});
