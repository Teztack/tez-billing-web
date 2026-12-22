import { expect, test, type Page } from "@playwright/test";

/*
  Reading a supplier's bill with free OCR, end to end in a real browser: a bill is drawn, photographed (a screenshot),
  uploaded, read by Tesseract from this site's /ocr files, and turned into a purchase to check.
*/

const BILL_HTML = `
<body style="font: 22px Arial, sans-serif; padding: 40px; width: 900px; background: #fff; color: #000">
  <div style="font-size: 28px; font-weight: bold">TIRUPPUR KNITS PVT LTD</div>
  <div>GSTIN: 33AAACT1234A1Z5</div>
  <div style="margin-top: 16px">Invoice No: TK/2026/0457 &nbsp;&nbsp; Date: 05/12/2026</div>
  <table style="margin-top: 20px; border-collapse: collapse; font-size: 22px">
    <tr><td style="width: 360px">Cotton Kurta M Navy</td><td style="width: 100px">6211</td><td style="width: 80px">10</td><td style="width: 140px">450.00</td><td style="width: 80px">5%</td><td>4500.00</td></tr>
    <tr><td>Cotton Kurta L Navy</td><td>6211</td><td>12</td><td>450.00</td><td>5%</td><td>5400.00</td></tr>
  </table>
  <div style="margin-top: 20px">Grand Total 10395.00</div>
</body>`;

async function signIn(page: Page) {
  await page.getByLabel("Email").fill("owner@acme.test");
  await page.getByLabel("Password").fill("password-1234");
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("a photographed supplier bill is read and turned into a purchase to check", async ({ page, browser }) => {
  // Loading the OCR engine and reading a page takes a while in a test browser
  test.setTimeout(150_000);
  // Draw the bill and take its "photo"
  const camera = await browser.newPage({ viewport: { width: 1000, height: 600 } });
  await camera.setContent(BILL_HTML);
  const photo = await camera.screenshot({ type: "png" });
  await camera.close();

  await page.goto("/read-bills");
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Read bills" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/Bill photos or PDFs/).setInputFiles({ name: "bill.png", mimeType: "image/png", buffer: photo });

  const review = page.locator("section").filter({ has: page.getByRole("heading", { name: "Supplier bill · bill.png" }) });
  await expect(review).toBeVisible({ timeout: 90_000 });
  await expect(review.getByLabel("Supplier's invoice number")).toHaveValue("TK/2026/0457");
  await expect(review.getByLabel("Invoice date")).toHaveValue("2026-12-05");
  // Found by its GSTIN among the suppliers
  await expect(review.getByLabel("Supplier", { exact: true })).toHaveValue("sup-1");
  const lines = review.getByRole("table", { name: "Lines read from bill.png" });
  await expect(lines).toContainText("Cotton Kurta M Navy");
  await expect(lines).toContainText("Cotton Kurta L Navy");
});
