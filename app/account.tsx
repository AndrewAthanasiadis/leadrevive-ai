"use client";
import { type User } from "@supabase/supabase-js";
import { useState, useEffect, useRef } from "react";
import { Layers, X } from "lucide-react";
import Workspace from "./workspace";
import { db, table, recoveryLink, type Row } from "./cloud";
type Mode = "Sign in" | "Create account" | "Reset password" | "Update password";
export default function Account({ ai }: { ai: boolean }) {
  const [user, identify] = useState<User | null | undefined>(undefined);
  const [mode, show] = useState<Mode | null>(null);
  const [notice, tell] = useState("");
  useEffect(() => {
    if (!db) {
      identify(null);
      return;
    }
    const { data } = db.auth.onAuthStateChange((event, session) => {
      identify(session?.user ?? null);
      if (
        event === "PASSWORD_RECOVERY" ||
        (event === "INITIAL_SESSION" && session && recoveryLink)
      ) {
        show("Update password");
      } else if (event === "SIGNED_OUT" || (event === "SIGNED_IN" && session))
        show((old) => (old === "Update password" && session ? old : null));
    });
    return () => data.subscription.unsubscribe();
  }, []);
  async function logout() {
    const { error } = await db.auth.signOut({ scope: "local" });
    if (error) tell("Could not sign out. Reconnect and retry.");
    else {
      identify(null);
      show(null);
      tell("");
    }
  }
  if (user === undefined)
    return <div className="accountPage">Opening workspace…</div>;
  return (
    <>
      {notice && <div role="alert">{notice}</div>}
      {user ? (
        <Cloud key={user.id} user={user} ai={ai} logout={logout} />
      ) : (
        <Workspace
          ai={ai}
          account={
            db ? (
              <button className="green" onClick={() => show("Sign in")}>
                Sign in
              </button>
            ) : null
          }
        />
      )}
      {mode && <Auth key={mode} mode={mode} show={show} />}
    </>
  );
}
function Auth({ mode, show }: { mode: Mode; show: (m: Mode | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, wait] = useState(false),
    [msg, note] = useState("");
  useEffect(() => {
    ref.current.showModal();
  }, []);
  const reset = mode === "Reset password",
    update = mode === "Update password",
    signup = mode === "Create account";
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim(),
      password = String(form.get("password"));
    const redirectTo = location.origin + "/";
    wait(true);
    note("");
    try {
      if (reset) {
        const { error } = await db.auth.resetPasswordForEmail(email, {
          redirectTo,
        });
        if (error) throw error;
        note(
          "If your account exists, check your inbox for the reset link. Open it on this computer.",
        );
      } else if (update) {
        const { error } = await db.auth.updateUser({ password });
        if (error) throw error;
        show(null);
      } else if (signup) {
        const { data, error } = await db.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        if (!data.session)
          note(
            "Check your inbox and confirm your email on this computer. Already registered? Sign in.",
          );
      } else {
        const { error } = await db.auth.signInWithPassword({ email, password });
        if (error) throw error;
        show(null);
      }
    } catch (err) {
      note(
        err instanceof Error ? err.message : "Could not connect. Try again.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <dialog className="auth" ref={ref} onCancel={() => show(null)}>
      <section>
        <div className="brand">
          <i>
            <Layers />
          </i>
          LeadRevive <em>AI</em>
        </div>
        <button aria-label="Close" onClick={() => show(null)}>
          <X />
        </button>
      </section>
      <h1>{mode}</h1>
      <p>
        {reset
          ? "Get a link to reset your password."
          : update
            ? "Choose a new password."
            : "Your private workspace syncs across devices. Demo leads stay on this browser."}
      </p>
      <form onSubmit={submit}>
        {!update && (
          <label>
            Email
            <input type="email" name="email" required autoComplete="email" />
          </label>
        )}
        {!reset && (
          <label>
            {update ? "New password" : "Password"}
            <input
              type="password"
              name="password"
              required
              minLength={signup || update ? 8 : 1}
              placeholder={signup || update ? "At least 8 characters" : ""}
              autoComplete={
                signup || update ? "new-password" : "current-password"
              }
            />
          </label>
        )}
        {msg && (
          <div role="status" className="info">
            {msg}
          </div>
        )}
        <button disabled={busy} className="green">
          {busy ? "Please wait…" : reset ? "Send reset link" : mode}
        </button>
      </form>
      {!update && (
        <section>
          <button
            className="link"
            onClick={() => show(signup || reset ? "Sign in" : "Create account")}
          >
            {signup || reset ? "Sign in" : "Create account"}
          </button>
          {!signup && !reset && (
            <button className="link" onClick={() => show("Reset password")}>
              Forgot password?
            </button>
          )}
        </section>
      )}
    </dialog>
  );
}
function Cloud({
  user,
  ai,
  logout,
}: {
  user: User;
  ai: boolean;
  logout: () => void;
}) {
  const [row, load] = useState<Row | null>(null),
    [failed, fail] = useState(false);
  useEffect(() => {
    let alive = true;
    db.from(table)
      .select("leads,follow_up_days,revision")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) fail(true);
        else load(data ?? { leads: [], follow_up_days: 7, revision: -1 });
      });
    return () => {
      alive = false;
    };
  }, [user.id]);
  if (!row)
    return (
      <div className="accountPage">
        {failed ? (
          <>
            <p>Could not load your workspace. No changes were made.</p>
            <button onClick={() => location.reload()}>Retry</button>
          </>
        ) : (
          "Loading your workspace…"
        )}
        <button onClick={logout}>Sign out</button>
      </div>
    );
  return (
    <Workspace
      ai={ai}
      cloud={{ ...row, id: user.id, email: user.email }}
      account={<button onClick={logout}>Sign out</button>}
    />
  );
}
