import { eq } from "drizzle-orm";
import { SignOut } from "@/auth/controls";
import { workspace } from "@/auth/server";
import { roleLabels } from "@/auth/roles";
import { TabbedPageHeader } from "@/agenda/ui";
import { listTelegramGroups } from "@/telegram/publication";
import { telegramUsername } from "@/telegram/client";
import { PairingForm } from "@/telegram/pairing-form";
import { unlinkTelegram } from "@/telegram/actions";
import { db } from "@/db/client";
import { telegramAccounts } from "@/db/schema";
import { SettingsTabs } from "../tabs";

export default async function Account({ params }: PageProps<"/unit/[slug]/pengaturan/akun">) {
  const { slug } = await params;
  const { user, unit } = await workspace(slug);
  const base = `/unit/${slug}/pengaturan`;
  const [[linked], groups] = await Promise.all([
    db().select().from(telegramAccounts).where(eq(telegramAccounts.userId, user.id)),
    listTelegramGroups(unit.id),
  ]);
  const bot = !linked && groups.length ? await telegramUsername() : undefined;
  return <>
    <TabbedPageHeader title="Akun saya" subtitle="Kelola profil dan koneksi akun."
      tabs={<SettingsTabs base={base} active="akun" admin={unit.role === "admin"} />} />
    <div className="editor-layout"><section className="panel form-stack"><h2>Profil akun</h2>
      <label>Nama<input value={user.name} readOnly /></label><label>Email kerja<input value={user.email} readOnly /></label><label>Peran<input value={roleLabels[unit.role]} readOnly /></label><SignOut />
    </section><aside className="panel form-stack editor-aside"><h2>Akun Telegram</h2>
      {linked ? <><p className="notice">Akun Telegram terhubung.</p><form action={unlinkTelegram.bind(null, slug)}><button className="button">Putuskan koneksi</button></form></>
        : bot ? <><p className="muted">Hubungkan akun untuk memperbarui status tugas dari bot.</p><PairingForm slug={slug} bot={bot} purpose="account" /></>
          : <p className="muted">Koneksi akun tersedia setelah grup Telegram unit terhubung dan bot dapat diakses.</p>}
    </aside></div>
  </>;
}
