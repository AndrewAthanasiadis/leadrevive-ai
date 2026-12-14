import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto(
    process.argv[2] || new URL("../docs/index.html", import.meta.url).href,
  );
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("AI Assistant");
  await click("Analyze lead");
  await page.getByText(/notes mention pricing/).waitFor();
  await click("Generate email");
  await click("Review draft");
  await click("Approve draft");
  await page.reload();
  await click("Leads");
  await page.getByRole("button", { name: "Approved" }).first().waitFor();
  assert.deepEqual(errors, []);
  console.log("Public demo passed");
} finally {
  await browser.close();
}
