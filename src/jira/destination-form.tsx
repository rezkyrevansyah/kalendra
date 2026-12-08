"use client";

import { useState } from "react";

export function JiraDestinationForm({ action, children, issueForm }: {
  action: string;
  children: React.ReactNode;
  issueForm?: React.ReactNode;
}) {
  const [changed, setChanged] = useState(false);
  return <>
    <form action={action} className="form-stack" onChange={() => setChanged(true)}>
      {children}
      <div><button className="button">Muat pilihan</button></div>
    </form>
    {changed && issueForm && <p className="muted" role="status">Tekan Muat pilihan untuk menggunakan tujuan atau pencarian terbaru.</p>}
    {!changed && issueForm}
  </>;
}
