import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(6000);
  p.on("pageerror", (e) => console.log(e.message));
  const user = {
    id: "00000000-0000-4000-8000-000000000001",
    email: "reader@example.test",
  };
  let row;
  await p.route("https://*.supabase.co/**", async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname;
    let json = {};
    if (path.endsWith("/token"))
      json = {
        access_token: "test-access",
        refresh_token: "test-refresh",
        expires_in: 3600,
        token_type: "bearer",
        user,
      };
    if (path.endsWith("/signup")) json = user;
    if (path.includes("leadrevive_workspaces")) {
      if (req.method() === "GET") json = row ? [row] : [];
      else {
        row = req.postDataJSON();
        json = [{ revision: row.revision }];
      }
    }
    await route.fulfill({ json });
  });
  await p.goto("http://127.0.0.1:3000");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).last().click();
  const fill = async () => {
    await p.getByLabel("Email", { exact: true }).fill(user.email);
    await p.getByLabel("Password", { exact: true }).fill("only-mocked");
  };
  await click("Sign in");
  await click("Create account");
  await fill();
  await click("Create account");
  await p.getByText(/Check your inbox and confirm/).waitFor();
  await click("Sign in");
  await click("Forgot password?");
  await p.getByLabel("Email", { exact: true }).fill(user.email);
  await click("Send reset link");
  await p.getByText(/If your account exists/).waitFor();
  await click("Sign in");
  await fill();
  await click("Sign in");
  await p.getByText(/Your private workspace is empty/).waitFor();
  await click("Add lead");
  for (const [label, value] of [
    ["name", "Private Lead"],
    ["company", "Private Co"],
    ["email", "lead@example.test"],
  ])
    await p.getByLabel(label, { exact: true }).fill(value);
  await click("Add lead");
  await p.getByText("Cloud synced").waitFor();
  assert.equal(row.leads.length, 1);
  await click("Automations");
  await p.locator("article select").selectOption("10");
  await p.getByText("Cloud synced").waitFor();
  assert.equal(row.revision, 1);
  await p.reload();
  await click("Leads");
  await p.getByText("Private Lead").waitFor();

  const synced = () => p.getByText("Cloud synced").waitFor();
  await click("Review");
  await click("Edit details");
  await p.getByLabel("company", { exact: true }).fill("Updated Co");
  await p.getByLabel("Deal value (€)").fill("8400.25");
  await click("Save changes");
  await synced();
  assert.equal(row.leads[0].company, "Updated Co");
  assert.equal(row.leads[0].value, 8400.25);
  await click("Review");
  await p.locator("summary").click();
  await p.getByLabel("Conversation summary").fill("Requested quote");
  await click("Log contact");
  await synced();
  assert.equal(row.leads[0].history[0].body, "Requested quote");
  await click("Review");
  await click("Approve draft");
  await synced();
  await click("Approved");
  await click("Review & send");
  let calls = 0;
  await p.route("**/api/send", async (route) => {
    calls++;
    assert.equal(route.request().postDataJSON().id, row.leads[0].approvalId);
    await route.fulfill({
      status: 503,
      json: { error: "No provider configured" },
    });
  });
  await click("Confirm & send");
  await p.getByText("No provider configured").waitFor();
  assert.equal(calls, 1);
  await click("Cancel");
  await click("Delete lead");
  await click("Cancel");
  assert.equal(row.leads.length, 1);
  await click("Delete lead");
  await click("Confirm deletion");
  await synced();
  assert.equal(row.leads.length, 0);
  await click("Sign out");
  await p.getByText("Papadopoulos Giorgos", { exact: true }).first().waitFor();
  await click("Leads");
  assert.equal(await p.getByText("Private Lead").count(), 0);
  console.log("Mock account flow passed");
} finally {
  await browser.close();
}
