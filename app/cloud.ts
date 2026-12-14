import { createClient } from "@supabase/supabase-js";
import { useEffect, useRef, useState } from "react";
import type { Lead } from "./model";

export const recoveryLink =
  typeof window !== "undefined" &&
  new URLSearchParams(location.hash.slice(1)).get("type") === "recovery";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const db =
  typeof window !== "undefined" && url && key?.startsWith("sb_publishable_")
    ? createClient(url, key)
    : null;
export const table = "leadrevive_workspaces";
export type Row = { leads: Lead[]; follow_up_days: number; revision: number };
export type CloudData = Row & { id: string; email: string };
export function useSync(
  cloud: CloudData | undefined,
  list: Lead[],
  limit: number,
) {
  const [retry, again] = useState(0),
    [saving, pending] = useState(false),
    [error, fail] = useState("");
  const saved = useRef(cloud);
  const dirty =
    cloud &&
    (saved.current.leads !== list || saved.current.follow_up_days !== limit);
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (!dirty || saving || error) return;
    const prev = saved.current;
    const next = {
      user_id: prev.id,
      leads: list,
      follow_up_days: limit,
      revision: prev.revision + 1,
    };
    pending(true);
    const query =
      prev.revision < 0
        ? db.from(table).insert(next)
        : db
            .from(table)
            .update(next)
            .eq("user_id", prev.id)
            .eq("revision", prev.revision);
    query
      .select("revision")
      .maybeSingle()
      .then(({ data, error }) => {
        if (data) saved.current = { ...prev, ...next };
        else
          fail(
            !error || error.code === "23505"
              ? "Another session changed this workspace. Reloading discards unsaved edits."
              : "Cloud save failed. Check your connection.",
          );
        pending(false);
      });
  }, [list, limit, dirty, saving, error, retry]);
  return {
    dirty,
    error,
    retry: () => {
      fail("");
      again((n) => n + 1);
    },
  };
}
