import { createClient } from "@supabase/supabase-js";
import { recordContact, type Lead, openLead } from "../../model";

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}
export async function POST(req: Request) {
  const {
    RESEND_API_KEY: key,
    RESEND_FROM: from,
    LEADREVIVE_OWNER_EMAIL: owner,
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: pub,
  } = process.env;
  if (
    process.env.NODE_ENV !== "development" ||
    req.headers.get("origin") !== "http://127.0.0.1:3000" ||
    req.headers.get("host") !== "127.0.0.1:3000"
  )
    return fail(403, "Email is restricted to the local workspace.");
  if (!key || !from || !owner || !url || !pub)
    return fail(
      503,
      "Configure Resend and the workspace owner in .env.local first.",
    );
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return fail(401, "Sign in again.");
  const db = createClient(url, pub, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const {
    data: { user },
  } = await db.auth.getUser(auth.slice(7));
  if (
    !user?.email_confirmed_at ||
    user.email?.toLowerCase() !== owner.trim().toLowerCase()
  )
    return fail(403, "Only the configured workspace owner can send.");
  const input = await req.json().catch(() => null);
  if (
    !input?.id ||
    typeof input.id !== "string" ||
    !/^[a-f0-9-]{36}$/i.test(input.id)
  )
    return fail(400, "Approve your draft before sending.");
  const table = "leadrevive_workspaces";
  const { data, error } = await db
    .from(table)
    .select("leads,revision")
    .eq("user_id", user.id)
    .single();
  if (error) return fail(503, "Could not verify the saved draft.");
  const leads: Lead[] = data.leads;
  const i = leads.findIndex((l) => l.approvalId === input.id);
  const l = leads[i];
  if (
    !l?.approved ||
    !openLead(l) ||
    l.email !== input.email ||
    l.subject !== input.subject ||
    l.draft !== input.draft
  )
    return fail(409, "Draft changed. Reload and review it again.");
  if (
    !/^[^\s,;<>@]+@[^\s,;<>@]+\.[^\s,;<>@]+$/.test(l.email) ||
    !l.subject?.trim() ||
    /[\r\n]/.test(l.subject) ||
    l.subject.length > 180 ||
    !l.draft?.trim() ||
    l.draft.length > 12000
  )
    return fail(400, "Check recipient, subject and message length.");
  if (/@example\.(com|org|net)$|\.(test|invalid|localhost)$/i.test(l.email))
    return fail(400, "Test addresses cannot receive email.");
  if (
    from.endsWith("@resend.dev") &&
    l.email.toLowerCase() !== owner.trim().toLowerCase()
  )
    return fail(
      400,
      "Test sender can only email the owner. Verify a domain to contact customers.",
    );
  let providerId: string;
  try {
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
        "Idempotency-Key": user.id + "/" + input.id,
      },
      body: JSON.stringify({
        from,
        to: [l.email],
        subject: l.subject,
        text: l.draft,
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!result.ok && result.status < 500)
      return fail(
        result.status,
        "Resend rejected this request. Check the sender, recipient and API settings.",
      );
    const payload = await result.json();
    if (!result.ok || !payload.id) throw Error();
    providerId = payload.id;
  } catch {
    return fail(502, "Send status unknown. Check Resend before trying again.");
  }
  leads[i] = recordContact(l, "Email submitted", l.draft, {
    subject: l.subject,
    to: l.email,
    providerId,
  });
  const saved = await db
    .from(table)
    .update({ leads, revision: data.revision + 1 })
    .eq("user_id", user.id)
    .eq("revision", data.revision)
    .select("revision")
    .maybeSingle();
  return Response.json({ providerId, logged: !!saved.data });
}
