"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ActionForm } from "@/ui/action-form";
import { checkPairing, startPairing } from "./actions";

export function PairingForm({ slug, bot, purpose }: { slug: string; bot: string; purpose: "group" | "account" }) {
  const [code, setCode] = useState("");
  const [pending, run] = useTransition();
  const [error, setError] = useState(false);
  const isGroup = purpose === "group";
  const command = "/hubungkan@" + bot + " " + code;
  if (!code) return <>
    <button className="button primary" disabled={pending} onClick={() => run(async () => {
      try { setCode(await startPairing(slug, purpose)); } catch { setError(true); }
    })}>{pending ? "Menyiapkan…" : isGroup ? "Buat kode koneksi" : "Hubungkan Telegram"}</button>
    {error && <p className="error" role="alert">Kode belum bisa dibuat. Coba lagi.</p>}
  </>;
  return <ActionForm label={isGroup ? "Verifikasi grup" : "Periksa koneksi"} action={checkPairing.bind(null, slug, purpose, code)}>
    {isGroup ? <>
      <label>Perintah grup<input value={command} readOnly /></label>
      <p className="muted">Tambahkan bot ke grup privat, lalu kirim perintah ini di grup. Kode berlaku 10 menit.</p>
    </> : <>
      <Link className="button" href={"https://t.me/" + bot + "?start=" + code} target="_blank" rel="noreferrer">Buka bot Telegram</Link>
      <p className="muted">Tekan Mulai di Telegram, lalu periksa koneksi di sini.</p>
    </>}
  </ActionForm>;
}
