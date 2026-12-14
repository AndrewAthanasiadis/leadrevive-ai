import { registerHooks } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";
registerHooks({
  resolve(spec, ctx, next) {
    return next(spec === "../../model" ? "../../model.ts" : spec, ctx);
  },
});
const { POST } = await import("../app/api/send/route.ts");
test("mail requires an exact owner-approved draft and logs only after acceptance", async (t) => {
  const owner = "owner@mock.local";
  Object.assign(process.env, {
    NODE_ENV: "development",
    NEXT_PUBLIC_SUPABASE_URL: "https://mock.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "mock",
    RESEND_API_KEY: "fake",
    RESEND_FROM: "onboarding@resend.dev",
    LEADREVIVE_OWNER_EMAIL: owner,
  });
  let user = {
    id: crypto.randomUUID(),
    email: owner,
    email_confirmed_at: "confirmed",
  };
  const input = {
    id: crypto.randomUUID(),
    draft: "Hello!",
    subject: "Proposal",
    email: owner,
  };
  let record = {
    revision: 1,
    leads: [{ ...input, stage: "New", approvalId: input.id, approved: true }],
  };
  let calls = 0,
    reject = true,
    keys = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const request = new Request(url, options);
    const path = new URL(request.url).pathname;
    if (path === "/auth/v1/user") return Response.json(user);
    if (path === "/rest/v1/leadrevive_workspaces") {
      if (request.method === "GET") return Response.json(record);
      record = await request.json();
      return Response.json([{ revision: record.revision }]);
    }
    if (request.url === "https://api.resend.com/emails") {
      calls++;
      keys.push(request.headers.get("Idempotency-Key"));
      assert.deepEqual((await request.json()).to, [owner]);
      return reject
        ? Response.json({ error: "mock" }, { status: 422 })
        : Response.json({ id: "mock-id" });
    }
    throw Error("Unexpected request");
  });
  const send = (payload = input) =>
    POST(
      new Request("http://127.0.0.1:3000/api/send", {
        method: "POST",
        headers: {
          host: "127.0.0.1:3000",
          origin: "http://127.0.0.1:3000",
          authorization: "Bearer test",
        },
        body: JSON.stringify(payload),
      }),
    );
  user.email = "another@mock.local";
  assert.equal((await send()).status, 403);
  user.email = owner;
  assert.equal((await send({ ...input, draft: "Changed" })).status, 409);
  assert.equal(calls, 0);
  assert.equal((await send()).status, 422);
  assert.equal(record.revision, 1);
  reject = false;
  assert.deepEqual(await (await send()).json(), {
    providerId: "mock-id",
    logged: true,
  });
  assert.equal(keys[0], user.id + "/" + input.id);
  assert.equal(keys[0], keys[1]);
  assert.equal(record.leads[0].history[0].body, input.draft);
  assert.equal((await send()).status, 409);
  assert.equal(calls, 2);
});
