"use client";

import { startTransition, useActionState } from "react";
import Link from "next/link";
import type { FormState } from "@/agenda/actions";

export function ActionForm({ action, label, children, className = "form-stack", cancelTo, secondary = false }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  label: string;
  children?: React.ReactNode;
  className?: string;
  cancelTo?: string;
  secondary?: boolean;
}) {
  const [state, submit, pending] = useActionState(action, null);
  return <form action={submit} className={className} onSubmit={(event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => submit(form));
  }}>
    {children}
    {state?.error && <p className="error" role="alert">{state.error}</p>}
    <div className={cancelTo ? "form-actions" : undefined}>
      {cancelTo && <Link className="button" href={cancelTo}>Batal</Link>}
      <button className={secondary ? "button" : "button primary"} disabled={pending}>{pending ? "Memproses…" : label}</button>
    </div>
  </form>;
}
