"use client";
import { useEffect, useState, useRef } from "react";
import {
  LayoutDashboard,
  Users,
  Columns3,
  Sparkles,
  Zap,
  CalendarClock,
  Plus,
  Upload,
  ArrowUpRight,
  ArrowRight,
  X,
  Layers,
  Clock3,
  BriefcaseBusiness,
  Search,
  Activity,
  Settings2,
  ChevronRight,
  Menu,
} from "lucide-react";
import { ContactLog, SendReview } from "./contact";
import { Assistant } from "./assistant";
import { type CloudData, useSync } from "./cloud";
import Papa from "papaparse";
import {
  type Lead,
  recordContact,
  euro,
  localDemo,
  stages,
  age,
  score,
  priority,
  seed,
  template,
  openLead,
  day,
  today,
} from "./model";
const tabs = [
  "Overview",
  "Leads",
  "Pipeline",
  "Follow-ups",
  "Automations",
  "AI Assistant",
];
const icons = [LayoutDashboard, Users, Columns3, CalendarClock, Zap, Sparkles];

const sum = (list: Lead[]) => list.reduce((v, l) => v + l.value, 0);
const colors = [
  "#98e2ca",
  "#6a9cfa",
  "#a994ef",
  "#0aa47b",
  "#edbc63",
  "#abb6c4",
];
const blank: Lead = {
  name: "",
  company: "",
  email: "",
  stage: "New",
  last: 0,
  value: 0,
  notes: "",
};
export default function Workspace({
  ai,
  cloud,
  account,
}: {
  ai: boolean;
  cloud?: CloudData;
  account: React.ReactNode;
}) {
  const [list, set] = useState<Lead[]>(cloud?.leads ?? []),
    [limit, threshold] = useState(cloud?.follow_up_days ?? 7),
    [tab, go] = useState(0),
    [q, search] = useState(""),
    [filter, select] = useState("All"),
    [modal, show] = useState(""),
    [l, edit] = useState(blank),
    [idx, index] = useState(-1),
    [msg, note] = useState(""),
    [chosen, choose] = useState(""),
    [menu, toggle] = useState(false),
    [days, period] = useState(14);
  const [ready, loaded] = useState(false),
    [busy, lock] = useState(false);
  const sync = useSync(cloud, list, limit);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (cloud) return;
    set(localDemo(JSON.parse(localStorage.leads || "null")));
    threshold(Number(localStorage.limit) || 7);
    loaded(true);
  }, []);
  useEffect(() => {
    if (!cloud && ready) {
      localStorage.leads = JSON.stringify(list);
      localStorage.limit = String(limit);
    }
  }, [list, limit, ready]);
  function navigate(i: number) {
    go(i);
    toggle(false);
    search("");
    select("All");
  }
  function open(title: string, item = blank) {
    note("");
    index(list.indexOf(item));
    edit(item === blank ? { ...blank, last: Date.now() } : item);
    show(title);
    dialog.current?.showModal();
  }
  function close() {
    dialog.current?.close();
    show("");
  }
  function save(item: Lead) {
    item = {
      ...item,
      name: item.name.trim(),
      company: item.company.trim(),
      email: item.email.trim(),
    };
    if (!Number.isFinite(item.value) || item.value < 0)
      return note("Check deal value.");
    if (
      !item.name.trim() ||
      !item.company.trim() ||
      !/^\S+@\S+\.\S+$/.test(item.email) ||
      list.some(
        (a, i) =>
          i !== idx && a.email.toLowerCase() === item.email.toLowerCase(),
      )
    )
      return note("Check name, company and unique email.");
    if (
      idx >= 0 &&
      (
        [
          "stage",
          "notes",
          "last",
          "due",
          "name",
          "company",
          "email",
          "value",
        ] as const
      ).some((k) => item[k] !== list[idx][k])
    )
      item = { ...item, session: undefined };
    if (idx >= 0 && item.name !== list[idx].name)
      item.demoGivenName = undefined;
    if (!item.approved) item.approvalId = undefined;
    set(idx < 0 ? [item, ...list] : list.map((a, i) => (i === idx ? item : a)));
    close();
  }
  const active = list.filter(openLead),
    due = active
      .filter((a) => priority(a, limit))
      .sort((a, b) => score(b) - score(a)),
    scheduled = active
      .filter((a) => a.due && a.due > today())
      .sort((a, b) => a.due!.localeCompare(b.due!));
  const groups = stages.map((s) => list.filter((a) => a.stage === s));
  const visible = (tab === 3 ? [...due, ...scheduled] : list).filter(
    (a) =>
      (filter === "All" || a.stage === filter) &&
      [a.name, a.company, a.email]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const bars = Array.from(
    { length: days },
    (_, i) => list.filter((a) => age(a) === days - i - 1).length,
  );
  const max = Math.ceil(Math.max(4, ...bars) / 4) * 4,
    total = active.length || 1;
  const focus = active.find((a) => a.email === chosen) ?? due[0] ?? active[0];
  function table(rows: Lead[]) {
    return (
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Lead",
                "Stage",
                "Deal value",
                "Last contact",
                "Priority",
                "",
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((a, i) => (
              <tr key={a.email} onClick={() => open("Follow-up", a)}>
                <td>
                  <div className="row">
                    <b className={"avatar c" + (i % 4)}>
                      {a.name
                        .split(" ")
                        .slice(0, 2)
                        .map((p) => p[0])
                        .join("")}
                    </b>
                    <div>
                      <strong>{a.name}</strong>
                      <small>{a.company}</small>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={"pill s" + stages.indexOf(a.stage)}>
                    {a.stage}
                  </span>
                </td>
                <td>
                  <strong>{euro(a.value)}</strong>
                </td>
                <td>
                  {age(a) ? age(a) + "d ago" : "Today"}
                  {a.due && <small>Due {a.due}</small>}
                </td>
                <td>
                  {openLead(a) ? (
                    <strong className="rating">
                      <Activity size={15} />
                      {score(a)}
                    </strong>
                  ) : (
                    "—"
                  )}
                </td>
                <td>
                  <button className="light">
                    {a.approved
                      ? "Approved"
                      : openLead(a)
                        ? "Review"
                        : "Details"}{" "}
                    <ChevronRight size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No matching leads.</p>}
      </div>
    );
  }
  return (
    <>
      <aside className={menu ? "visible" : ""}>
        <div className="brand">
          <i>
            <Layers />
          </i>
          LeadRevive <em>AI</em>
        </div>
        <label>WORKSPACE</label>
        {tabs.map((t, i) => {
          const Icon = icons[i];
          return (
            <button
              key={t}
              className={tab === i ? "selected" : ""}
              onClick={() => navigate(i)}
            >
              <Icon />
              {t}
              {i === 3 && <em>{due.length}</em>}
            </button>
          );
        })}
        <div className="bottom">
          {cloud ? (
            <div className="info">
              <strong>Private workspace</strong>
              <small style={{ overflowWrap: "anywhere" }}>{cloud.email}</small>
              <small>Email requires confirmation.</small>
            </div>
          ) : (
            <>
              <div className="info">
                <strong>
                  <Zap size={15} /> Demo workspace
                </strong>
                <small>Saved on this browser. Emails stay as drafts.</small>
                <button onClick={() => open("Reset demo")}>Reset demo</button>
              </div>
              <div className="row">
                <b className="avatar">AA</b>
                <div>
                  <strong>Athanasiadis Andreas</strong>
                  <small>Workspace owner</small>
                </div>
              </div>
            </>
          )}
        </div>
      </aside>
      <main>
        <header>
          <button className="mobile" onClick={() => toggle(!menu)}>
            <Menu />
          </button>{" "}
          Workspace <ChevronRight size={14} /> <strong>{tabs[tab]}</strong>
          <span className="status">
            {cloud
              ? sync.error
                ? "Unsaved"
                : sync.dirty
                  ? "Saving…"
                  : "Cloud synced"
              : "Demo mode"}
          </span>
          <fieldset disabled={!!sync.dirty && !sync.error}>{account}</fieldset>
        </header>
        <article>
          {sync.error && (
            <div role="alert">
              {sync.error}
              <button onClick={sync.retry}>Retry save</button>
            </div>
          )}
          {cloud && !list.length && (
            <div className="info">
              Your private workspace is empty. Add a lead or import a CSV to get
              started.
            </div>
          )}
          <section>
            <div>
              <h1>{tabs[tab]}</h1>
              {!!list.length && (
                <sub>
                  {
                    [
                      "Your sales pipeline at a glance.",
                      list.length + " leads in your workspace",
                      euro(sum(active)) + " in open deals",
                      due.length + " due · " + scheduled.length + " scheduled",
                      "Manage your follow-up rules.",
                      "Analyze a deal, plan your conversation and draft a reply.",
                    ][tab]
                  }
                </sub>
              )}
            </div>
            <div className="row">
              <button onClick={() => open("Import CSV")}>
                <Upload />
                Import CSV
              </button>
              <button className="green" onClick={() => open("Add lead")}>
                <Plus />
                Add lead
              </button>
            </div>
          </section>
          {tab === 5 &&
            (focus ? (
              <>
                <select
                  className="picker"
                  aria-label="Select lead"
                  value={focus.email}
                  onChange={(e) => choose(e.target.value)}
                >
                  {active.map((a) => (
                    <option key={a.email} value={a.email}>
                      {a.name} · {a.company}
                    </option>
                  ))}
                </select>
                <Assistant
                  key={JSON.stringify([
                    focus.email,
                    focus.notes,
                    focus.stage,
                    focus.last,
                    focus.due,
                  ])}
                  lead={focus}
                  ai={ai}
                  update={(session) =>
                    set((prev) =>
                      prev.map((a) => (a === focus ? { ...a, session } : a)),
                    )
                  }
                  review={(draft) => {
                    open("Follow-up", focus);
                    if (draft) edit({ ...focus, draft, approved: false });
                  }}
                />
              </>
            ) : (
              <p>Add an open lead to get started.</p>
            ))}
          {tab === 0 && (
            <>
              <div className="stats">
                {[Users, BriefcaseBusiness, Clock3, Sparkles].map((Icon, i) => (
                  <button
                    className="card"
                    key={i}
                    onClick={() => navigate([1, 2, 3, 3][i])}
                  >
                    <i className={"c" + i}>
                      <Icon />
                    </i>
                    {
                      [
                        "Total leads",
                        "Open pipeline",
                        "Follow-ups due",
                        "Revenue at risk",
                      ][i]
                    }
                    <ArrowUpRight />
                    <b>
                      {
                        [
                          list.length,
                          euro(sum(active)),
                          due.length,
                          euro(sum(due)),
                        ][i]
                      }
                    </b>
                  </button>
                ))}
              </div>
              <div className="charts">
                <div className="card">
                  <section>
                    <h2>Contact activity</h2>
                    <select
                      value={days}
                      onChange={(e) => period(+e.target.value)}
                    >
                      {[7, 14, 30].map((n) => (
                        <option key={n} value={n}>
                          Last {n} days
                        </option>
                      ))}
                    </select>
                  </section>
                  <small>Leads by most recent contact</small>
                  <div className="plot">
                    {[0, 1, 2, 3, 4].map((n) => (
                      <div
                        className="grid"
                        key={n}
                        style={{ bottom: n * 25 + "%" }}
                      >
                        {Math.round((n * max) / 4)}
                      </div>
                    ))}
                    {bars.map((v, i) => {
                      const date = new Date(
                        Date.now() - (days - i - 1) * day,
                      ).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                      });
                      return (
                        <div
                          className="bar"
                          key={i}
                          title={date + " · " + v + " leads"}
                          style={{ height: (v / max) * 100 + "%" }}
                        >
                          {i % Math.ceil(days / 7) === 0 && (
                            <small>{date}</small>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="card">
                  <section>
                    <h2>Open deals by stage</h2>
                    <button className="link" onClick={() => navigate(2)}>
                      <ArrowUpRight />
                    </button>
                  </section>
                  <div className="breakdown">
                    <div
                      className="ring"
                      style={{
                        background: active.length
                          ? "conic-gradient(" +
                            groups
                              .slice(0, 4)
                              .map(
                                (g, i) =>
                                  colors[i] +
                                  " " +
                                  sumLengths(i) +
                                  "% " +
                                  sumLengths(i + 1) +
                                  "%",
                              )
                              .join(",") +
                            ")"
                          : "#eee",
                      }}
                    >
                      <div>
                        <b>{active.length}</b>
                        <small>Open deals</small>
                      </div>
                    </div>
                    <div>
                      {groups.slice(0, 4).map((g, i) => (
                        <p key={i}>
                          <u style={{ background: colors[i] }} />
                          {stages[i]}
                          <strong>{g.length}</strong>
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              <div className="card flush">
                <section>
                  <h2>
                    <Sparkles color="#00976e" /> Priority follow-ups
                  </h2>
                  <button className="link" onClick={() => navigate(3)}>
                    View all <ArrowRight />
                  </button>
                </section>
                {table(due.slice(0, 5))}
              </div>
            </>
          )}
          {(tab === 1 || tab === 3) && (
            <div className="card flush">
              <section>
                <div className="row">
                  <Search />
                  <input
                    placeholder="Search leads"
                    value={q}
                    onChange={(e) => search(e.target.value)}
                  />
                </div>
                <select value={filter} onChange={(e) => select(e.target.value)}>
                  {["All", ...stages].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </section>
              {table(visible)}
            </div>
          )}
          {tab === 2 && (
            <div className="board">
              {groups.map((g, i) => (
                <div key={i}>
                  <h2>
                    <u style={{ background: colors[i] }} />
                    {stages[i]} · {g.length}
                  </h2>
                  <p>{euro(sum(g))}</p>
                  {g.map((a) => (
                    <button
                      key={a.email}
                      className="card"
                      onClick={() => open("Follow-up", a)}
                    >
                      {a.name}
                      <small>{a.company}</small>
                      {euro(a.value)}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
          {tab === 4 && (
            <div className="card">
              <h2>
                <Settings2 /> Automatic follow-up queue
              </h2>
              <p>
                Flag open deals after{" "}
                <select
                  value={limit}
                  onChange={(e) => threshold(+e.target.value)}
                >
                  {[3, 5, 7, 10, 14, 21].map((n) => (
                    <option key={n} value={n}>
                      {n} days
                    </option>
                  ))}
                </select>{" "}
                without contact. Scheduled dates override this rule.
              </p>
              <p>
                Revenue at risk is the total value of deals due for follow-up.
                Priority combines stage, time since contact and deal size. It is
                not a probability.
              </p>
              <button className="green" onClick={() => navigate(3)}>
                Review {due.length} leads
              </button>
            </div>
          )}
        </article>
      </main>
      <dialog
        ref={dialog}
        onCancel={(e) => (busy ? e.preventDefault() : show(""))}
      >
        <section>
          <h2>{modal}</h2>
          <button disabled={busy} onClick={close}>
            <X />
          </button>
        </section>
        {modal === "Send email" ? (
          <SendReview
            lead={l}
            busy={busy}
            lock={lock}
            back={() => show("Follow-up")}
          />
        ) : modal === "Delete lead" ? (
          <>
            <p>
              Delete <strong>{list[idx]?.name}</strong> and all saved notes,
              drafts and communication history? This cannot be undone.
            </p>
            <footer>
              <button onClick={() => show("Follow-up")}>Cancel</button>
              <button
                className="danger"
                disabled={!!sync.dirty}
                onClick={() => {
                  set(list.filter((_, i) => i !== idx));
                  close();
                }}
              >
                Confirm deletion
              </button>
            </footer>
          </>
        ) : modal === "Reset demo" ? (
          <>
            <p>Replace all local edits and imports with sample data?</p>
            <button
              className="green"
              onClick={() => {
                set(seed());
                threshold(7);
                navigate(0);
                close();
              }}
            >
              Reset demo
            </button>
          </>
        ) : modal === "Import CSV" ? (
          <>
            <p>
              Use these headers. Value in euros, days since contact as a whole
              number. Up to 1,000 rows.
            </p>
            <code>name,company,email,value,stage,days,notes</code>
            <p>Stages — {stages.join(", ")}</p>
            <input
              type="file"
              accept=".csv"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 1000000) return note("File exceeds 1 MB.");
                const parsed = Papa.parse<Record<string, string>>(
                  await file.text(),
                  {
                    header: true,
                    skipEmptyLines: "greedy",
                    transform: (v) => v.trim(),
                  },
                );
                const seen = new Set(list.map((a) => a.email.toLowerCase()));
                const rows = parsed.data.map((a) => ({
                  ...blank,
                  name: a.name,
                  company: a.company,
                  email: a.email,
                  value: Number(a.value),
                  stage: a.stage,
                  last: Date.now() - day * Number(a.days),
                  notes: a.notes || "",
                }));
                if (
                  parsed.errors.length ||
                  !rows.length ||
                  rows.length > 1000 ||
                  rows.some((a, i) => {
                    const key = a.email?.toLowerCase();
                    if (
                      !a.name ||
                      !a.company ||
                      !key ||
                      !/^\S+@\S+\.\S+$/.test(key) ||
                      seen.has(key) ||
                      !stages.includes(a.stage) ||
                      !parsed.data[i].value ||
                      !parsed.data[i].days ||
                      !Number.isSafeInteger(a.value) ||
                      a.value < 0 ||
                      !Number.isInteger(age(a)) ||
                      age(a) < 0 ||
                      age(a) > 36500 ||
                      !Number.isInteger(+parsed.data[i].days)
                    )
                      return true;
                    seen.add(key);
                    return false;
                  })
                )
                  return note(
                    "Check headers, unique emails, stages and non-negative whole numbers.",
                  );
                set([...rows, ...list]);
                navigate(1);
                close();
              }}
            />
          </>
        ) : modal === "Follow-up" ? (
          <>
            <h3>
              {l.name} · {l.company}
            </h3>
            <small>
              {l.email} · {euro(l.value)} · {age(l)} days since contact
            </small>
            <footer>
              <button onClick={() => show("Edit lead")}>Edit details</button>
              <button className="danger" onClick={() => show("Delete lead")}>
                Delete lead
              </button>
            </footer>
            <ContactLog lead={l} save={save} />
            <label>
              Stage
              <select
                value={l.stage}
                onChange={(e) =>
                  edit({ ...l, stage: e.target.value, approved: false })
                }
              >
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Notes
              <textarea
                value={l.notes}
                onChange={(e) =>
                  edit({ ...l, notes: e.target.value, approved: false })
                }
              />
            </label>
            {openLead(l) && (
              <>
                <div className="info">
                  Priority {score(l)}/99 ·{" "}
                  {age(l) >= limit ? "Reconnect" : "Check in"} —{" "}
                  {/budget|cost|price/i.test(l.notes)
                    ? "address pricing concerns"
                    : l.stage === "Proposal"
                      ? "ask for proposal feedback"
                      : "confirm the next step"}
                  .
                </div>
                <label>
                  Next follow-up
                  <input
                    type="date"
                    min={today()}
                    value={l.due || ""}
                    onChange={(e) => edit({ ...l, due: e.target.value })}
                  />
                </label>
                <label>
                  Subject
                  <input
                    maxLength={180}
                    value={l.subject ?? "Follow-up · " + l.company}
                    onChange={(e) =>
                      edit({ ...l, subject: e.target.value, approved: false })
                    }
                  />
                </label>
                <label>
                  {l.approved
                    ? "Approved draft"
                    : l.draft
                      ? "Email draft"
                      : "Suggested email · rule-based"}
                  <textarea
                    rows={7}
                    value={l.draft ?? template(l)}
                    onChange={(e) =>
                      edit({ ...l, draft: e.target.value, approved: false })
                    }
                  />
                </label>
                <button
                  className="green"
                  onClick={() => {
                    save(l);
                    choose(l.email);
                    navigate(5);
                  }}
                >
                  <Sparkles />
                  Save & open AI Assistant
                </button>
                <small>
                  {cloud
                    ? "Approval saves a draft. Reopen it to review and send."
                    : "Demo only. Emails stay as drafts."}
                </small>
              </>
            )}
            <footer>
              <button onClick={() => save(l)}>Save</button>
              {cloud && l.approved && l.approvalId && openLead(l) && (
                <button
                  className="green"
                  disabled={!!sync.dirty}
                  onClick={() => show("Send email")}
                >
                  Review & send
                </button>
              )}
              {openLead(l) && (
                <>
                  <button
                    onClick={() =>
                      save(recordContact(l, "Contact", "Marked as contacted"))
                    }
                  >
                    Mark contacted
                  </button>
                  <button
                    disabled={
                      !(l.draft ?? template(l)).trim() ||
                      !(l.subject ?? l.company).trim() ||
                      !!(l.approved && l.approvalId)
                    }
                    className="green"
                    onClick={() =>
                      save({
                        ...l,
                        approved: true,
                        approvalId: crypto.randomUUID(),
                        subject: l.subject ?? "Follow-up · " + l.company,
                        draft: l.draft ?? template(l),
                      })
                    }
                  >
                    Approve draft
                  </button>
                </>
              )}
            </footer>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save(l);
            }}
          >
            {(["name", "company", "email", "value", "notes"] as const).map(
              (k) => (
                <label key={k}>
                  {k === "value" ? "Deal value (€)" : k}
                  <input
                    required={k !== "notes"}
                    type={
                      k === "email"
                        ? "email"
                        : k === "value"
                          ? "number"
                          : "text"
                    }
                    min="0"
                    step="0.01"
                    value={l[k]}
                    onChange={(e) =>
                      edit({
                        ...l,
                        approved: false,
                        [k]: k === "value" ? +e.target.value : e.target.value,
                      })
                    }
                  />
                </label>
              ),
            )}
            <footer>
              {idx >= 0 && (
                <button
                  type="button"
                  onClick={() => {
                    edit(list[idx]);
                    show("Follow-up");
                    note("");
                  }}
                >
                  Cancel
                </button>
              )}
              <button className="green">
                {idx >= 0 ? "Save changes" : "Add lead"}
              </button>
            </footer>
          </form>
        )}
        {msg && <p role="alert">{msg}</p>}
      </dialog>
    </>
  );
  function sumLengths(i: number) {
    return (groups.slice(0, i).reduce((n, g) => n + g.length, 0) / total) * 100;
  }
}
