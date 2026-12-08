"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { loadJiraAssignees } from "@/jira/actions";

type Person = { accountId: string; displayName: string };

// Dropdown assignee dari anggota Jira. Tombol Muat menyegarkan daftar langsung dari Jira.
export function AssigneePicker({ slug }: { slug: string }) {
  const [people, setPeople] = useState<Person[]>([]);
  const [error, setError] = useState<string>();
  const [loaded, setLoaded] = useState(false);
  const [pending, startTransition] = useTransition();

  const load = useCallback(() => startTransition(async () => {
    const result = await loadJiraAssignees(slug);
    if ("error" in result) setError(result.error);
    else { setPeople(result.assignees); setError(undefined); }
    setLoaded(true);
  }), [slug]);

  useEffect(() => { load(); }, [load]);

  return <div className="assignee-picker">
    <label>Assignee Jira
      <span className="assignee-row">
        <select name="assignee" required defaultValue="" disabled={pending && !people.length}>
          <option value="">{pending && !people.length ? "Memuat anggota Jira…" : "Pilih assignee"}</option>
          {people.map((person) => <option key={person.accountId} value={person.accountId}>{person.displayName}</option>)}
        </select>
        <button type="button" className="button" onClick={load} disabled={pending}>{pending ? "Memuat…" : "Muat"}</button>
      </span>
    </label>
    {error && <p className="error" role="alert">{error}</p>}
    {loaded && !error && !people.length && <p className="muted">Belum ada anggota Jira yang bisa ditugaskan di project ini.</p>}
  </div>;
}
