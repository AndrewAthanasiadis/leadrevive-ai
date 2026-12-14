import { useState } from "react";
import { History, Send } from "lucide-react";
import { db } from "./cloud";
import { type Lead, recordContact } from "./model";

export function ContactLog({
  lead,
  save,
}: {
  lead: Lead;
  save: (item: Lead) => void;
}) {
  const [channel, select] = useState("Call"),
    [body, write] = useState("");
  return (
    <details className="log">
      <summary>
        <History />
        Communication history ({lead.history?.length ?? 0})
      </summary>
      <label>
        Channel
        <select value={channel} onChange={(e) => select(e.target.value)}>
          {[
            "Call",
            "Meeting",
            "Email received",
            "Email sent manually",
            "Message",
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Conversation summary
        <textarea
          maxLength={4000}
          value={body}
          onChange={(e) => write(e.target.value)}
          placeholder="What did you discuss?"
        />
      </label>
      <button
        disabled={!body.trim()}
        onClick={() => save(recordContact(lead, channel, body.trim()))}
      >
        Log contact
      </button>
      <small>
        Logging saves this lead, updates last contact and clears the previous
        reminder.
      </small>
      {lead.history?.map((h, i) => (
        <div className="entry" key={i}>
          <strong>{h.channel}</strong>
          <small>{new Date(h.at).toLocaleString("el-GR")}</small>
          {h.to && <small>To {h.to}</small>}
          <b>{h.subject}</b>
          <p>{h.body}</p>
          {h.providerId && <small>Resend ID {h.providerId}</small>}
        </div>
      ))}
    </details>
  );
}
export function SendReview({
  lead,
  back,
  lock,
  busy,
}: {
  lead: Lead;
  back: () => void;
  lock: (v: boolean) => void;
  busy: boolean;
}) {
  const [msg, note] = useState(""),
    [finished, done] = useState(false);
  async function send() {
    let accepted = false;
    lock(true);
    note("");
    try {
      const { data } = await db.auth.getSession();
      if (!data.session) return note("Sign in again.");
      const res = await fetch("/api/send", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + data.session.access_token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: lead.approvalId,
          email: lead.email,
          subject: lead.subject,
          draft: lead.draft,
        }),
      });
      const result = await res.json();
      if (!res.ok) return note(result.error || "Check Resend before retrying.");
      accepted = true;
      done(true);
      note(
        result.logged
          ? "Accepted by Resend. Saved in communication history. Delivery is not yet confirmed."
          : "Accepted by Resend but history was not saved. Do not resend. Log it manually. Reference " +
              result.providerId,
      );
    } catch {
      note("Send status unknown. Check Resend before trying again.");
    } finally {
      if (!accepted) lock(false);
    }
  }
  return (
    <div className="mail">
      <p>
        To <strong>{lead.email}</strong>
      </p>
      <strong>{lead.subject}</strong>
      <p>{lead.draft}</p>
      {msg && (
        <div className="info" role="status">
          {msg}
        </div>
      )}
      {finished ? (
        <button className="green" onClick={() => location.reload()}>
          Reload workspace
        </button>
      ) : (
        <>
          <small>
            Confirming sends this email now through Resend. This cannot be
            undone.
          </small>
          <footer>
            <button disabled={busy} onClick={back}>
              Cancel
            </button>
            <button className="green" disabled={busy} onClick={send}>
              <Send />
              {busy ? "Sending…" : "Confirm & send"}
            </button>
          </footer>
        </>
      )}
    </div>
  );
}
