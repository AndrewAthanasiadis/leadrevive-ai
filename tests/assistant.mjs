import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1376, height: 960 } });
  p.setDefaultTimeout(40000);
  p.on("pageerror", (err) => console.log(err.message));
  await p.goto("http://127.0.0.1:3000");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  async function ask(button, field) {
    const [res] = await Promise.all([
      p.waitForResponse((r) => r.url().endsWith("/api/draft")),
      click(button),
    ]);
    const data = await res.json();
    assert.ok(res.ok(), data.error);
    console.log(field, data[field]?.slice(0, 100));
    assert.ok(data[field]?.length);
    return data[field];
  }
  await click("Review");
  await click("Save & open AI Assistant");
  await p.getByLabel("Response language").selectOption("Greek");
  assert.match(await ask("Analyze lead", "objection"), /[Α-ω]/);
  await p
    .getByLabel("Question", { exact: true })
    .fill("Ποια ερώτηση θα έκανες για το budget;");
  assert.match(await ask("Send question", "chat"), /[Α-ω]/);
  await p.getByLabel("Response language").selectOption("English");
  const draft = await ask("Generate email", "draft");
  await p.getByText("Review draft", { exact: true }).waitFor();
  await p.screenshot({ path: "assistant.png", fullPage: true });
  await click("Review draft");
  assert.equal(await p.locator("dialog textarea").last().inputValue(), draft);
  await click("Approve draft");
  await p.getByLabel("Select lead").selectOption({ index: 1 });
  assert.equal(await p.locator(".question").count(), 0);
  await p.reload();
  await click("AI Assistant");
  await p.locator(".question").waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log("Assistant flow passed");
} finally {
  await browser.close();
}
