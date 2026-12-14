import { preview } from "./preview";
import { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  Send,
  MessageCircle,
  Mail,
  ArrowRight,
  Target,
  ShieldQuestion,
  Compass,
  CalendarClock,
} from "lucide-react";
import { Lead, age, euro, contactName } from "./model";
type Brief = {
  insight: string;
  objection: string;
  strategy: string;
  next: string;
};
export type Session = {
  brief?: Brief;
  messages: { question: string; answer: string }[];
  draft?: string;
};
const topics = [
  ["insight", "Buying signals", Target],
  ["objection", "Objection", ShieldQuestion],
  ["strategy", "Sales strategy", Compass],
  ["next", "Next action", CalendarClock],
] as const;
export function Assistant({
  lead,
  ai,
  review,
  update,
}: {
  update: (s: Session) => void;
  lead: Lead;
  ai: boolean;
  review: (draft?: string) => void;
}) {
  const [lang, language] = useState("English"),
    [input, type] = useState(""),
    [busy, wait] = useState(""),
    [error, warn] = useState("");
  const session = lead.session ?? {
    messages: [] as Session["messages"],
    brief: undefined,
    draft: undefined,
  };
  const { brief, messages, draft } = session;
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [messages]);
  const prompts =
    lang === "Greek"
      ? ["Πώς να απαντήσω στην ένσταση;", "Τι να ρωτήσω στην κλήση;"]
      : [
          "How should I handle the objection?",
          "What should I ask on the call?",
        ];
  async function run(mode: string, question = "") {
    if (busy) return;
    if (!ai) {
      const result = preview(lead, lang, question);
      if (mode === "chat")
        update({
          ...session,
          messages: [...messages, { question, answer: result.chat }].slice(-12),
        });
      else if (mode === "brief") update({ ...session, brief: result.brief });
      else update({ ...session, draft: result.draft });
      return;
    }
    wait(mode);
    warn("");
    try {
      const { name, company, value, notes, stage, due } = lead;
      const r = await fetch("/api/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          language: lang,
          name: lead.demoGivenName
            ? lead.demoGivenName + " " + name.split(" ")[0]
            : name,
          company,
          stage,
          value,
          notes,
          due,
          days: age(lead),
          question,
          history: mode === "brief" ? [] : messages.slice(-4),
          brief: mode === "brief" ? undefined : brief,
        }),
      });
      const data = await r.json();
      if (!r.ok) return warn(data.error || "Try again.");
      if (mode === "chat") {
        update({
          ...session,
          messages: [...messages, { question, answer: data.chat }].slice(-12),
        });
        type("");
      } else if (mode === "brief") update({ ...session, brief: data });
      else update({ ...session, draft: data.draft });
    } catch {
      warn("Connection interrupted. Try again.");
    } finally {
      wait("");
    }
  }
  return (
    <div className="coach">
      <div className="card context">
        <section>
          <h2>
            {lead.name} · {lead.company}
          </h2>
          <button disabled={!!busy} onClick={() => review()}>
            Edit lead
          </button>
        </section>
        <small>
          {lead.stage} · {euro(lead.value)} · Last contact {age(lead)}d ago{" "}
          {lead.due && " · Scheduled " + lead.due}
        </small>
        <p>{lead.notes || "No notes yet."}</p>
        <section>
          <div className="row">
            <select
              aria-label="Response language"
              disabled={!!busy}
              value={lang}
              onChange={(e) => language(e.target.value)}
            >
              <option>English</option>
              <option value="Greek">Ελληνικά</option>
            </select>
            <button
              className="green"
              disabled={!!busy}
              onClick={() => run("brief")}
            >
              <Sparkles />
              {busy === "brief"
                ? "Analyzing…"
                : brief
                  ? "Refresh analysis"
                  : "Analyze lead"}
            </button>
          </div>
          <small>
            {ai
              ? "Requests share this lead’s details (excluding email) and relevant chat with OpenAI."
              : "Interactive preview · Rule-based suggestions. No data leaves this browser."}
          </small>
        </section>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="panels">
        <div className="card">
          <h2>
            <Sparkles />
            Deal analysis
          </h2>
          {topics.map(([key, title, Icon]) => (
            <div className="topic" key={key}>
              <strong className="row">
                <Icon />
                {title}
              </strong>
              {brief ? (
                <p>{brief[key]}</p>
              ) : (
                <small>
                  {
                    {
                      insight: "Evidence of interest",
                      objection: "Concerns raised in notes",
                      strategy: "How to approach the conversation",
                      next: "Suggested timing and action",
                    }[key]
                  }
                </small>
              )}
            </div>
          ))}
        </div>
        <div className="card conversation">
          <section>
            <h2>
              <MessageCircle />
              {ai ? "Sales chat" : "Guided questions"}
            </h2>
            {!!messages.length && (
              <button
                className="link"
                disabled={!!busy}
                onClick={() => update({ ...session, messages: [] })}
              >
                Clear chat
              </button>
            )}
          </section>
          <div ref={thread} className="thread" aria-live="polite">
            {(!ai || !messages.length) && (
              <>
                <p>
                  Ask about {contactName(lead)}’s deal or prepare for your next
                  conversation.
                </p>
                {prompts.map((q) => (
                  <button
                    disabled={!!busy}
                    key={q}
                    onClick={() => run("chat", q)}
                  >
                    {q}
                    <ArrowRight />
                  </button>
                ))}
              </>
            )}
            {messages.map((m, i) => (
              <div key={i}>
                <p className="question">{m.question}</p>
                <p>{m.answer}</p>
              </div>
            ))}
          </div>
          {ai && (
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                if (input.trim()) run("chat", input.trim());
              }}
            >
              <input
                aria-label="Question"
                disabled={!!busy}
                maxLength={800}
                placeholder={
                  busy === "chat" ? "Thinking…" : "Ask about this deal…"
                }
                value={input}
                onChange={(e) => type(e.target.value)}
              />
              <button
                className="green"
                aria-label="Send question"
                disabled={!input.trim() || !!busy}
              >
                <Send />
              </button>
            </form>
          )}
        </div>
      </div>
      <div className="card">
        <section>
          <h2>
            <Mail />
            Follow-up email
          </h2>
          <button disabled={!!busy} onClick={() => run("draft")}>
            {busy === "draft"
              ? "Writing…"
              : draft
                ? "Regenerate"
                : "Generate email"}
          </button>
        </section>
        {draft ? (
          <>
            <p>{draft}</p>
            <button
              disabled={!!busy}
              className="green"
              onClick={() => review(draft)}
            >
              Review draft <ArrowRight />
            </button>
          </>
        ) : (
          <small>
            Use the analysis and recent conversation to write a draft. Nothing
            is sent automatically.
          </small>
        )}
      </div>
    </div>
  );
}
