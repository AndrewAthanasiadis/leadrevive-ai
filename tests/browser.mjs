import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto("http://127.0.0.1:3000");
  await p.getByText("Papadopoulos Giorgos", { exact: true }).first().waitFor();
  await p.screenshot({ path: "overview.png", fullPage: true });
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await click("Review");
  await click("Approve draft");
  await p.reload();
  await click("Approved");
  await click("Mark contacted");
  await click("Import CSV");
  await p
    .locator("input[type=file]")
    .setInputFiles({
      name: "sample.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "name,company,email,value,stage,days,notes\nJane Doe,Acme,jane@example.com,4000,New,8,demo",
      ),
    });
  await p.getByText("Jane Doe").waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.locator(".mobile").click();
  await click("Overview");
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
