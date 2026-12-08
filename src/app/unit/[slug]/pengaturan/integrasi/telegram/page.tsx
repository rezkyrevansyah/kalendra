import Link from "next/link";
import { adminWorkspace } from "@/auth/server";
import { PageTitle } from "@/agenda/ui";
import { telegramUsername } from "@/telegram/client";
import { PairingForm } from "@/telegram/pairing-form";

export default async function ConnectTelegram({ params }: PageProps<"/unit/[slug]/pengaturan/integrasi/telegram">) {
  const { slug } = await params;
  await adminWorkspace(slug);
  const bot = await telegramUsername();
  return <>
    <PageTitle title="Hubungkan grup Telegram" subtitle="Pengaturan" />
    <section className="panel detail-panel form-stack compact-panel">
      <h2>Grup tujuan</h2>
      {bot ? <PairingForm slug={slug} bot={bot} purpose="group" /> : <p className="error">Bot Telegram belum dapat diakses.</p>}
      <div><Link className="button" href={"/unit/" + slug + "/pengaturan/integrasi"}>Kembali</Link></div>
    </section>
  </>;
}
