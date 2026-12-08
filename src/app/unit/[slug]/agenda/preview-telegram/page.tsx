import Link from "next/link";
import { adminWorkspace } from "@/auth/server";
import { agendaPath, statusLabels } from "@/agenda/data";
import { formattedDate, formattedWeek, week } from "@/agenda/dates";
import { PageTitle } from "@/agenda/ui";
import { ActionForm } from "@/ui/action-form";
import { publishAgenda } from "@/telegram/actions";
import { listTelegramGroups, publicationPreview } from "@/telegram/publication";

export default async function PreviewTelegram({ params, searchParams }: PageProps<"/unit/[slug]/agenda/preview-telegram">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { unit } = await adminWorkspace(slug);
  const base = agendaPath(slug);
  const period = week(typeof query.minggu === "string" ? query.minggu : "");
  const [preview, groups] = await Promise.all([publicationPreview(unit, period), listTelegramGroups(unit.id)]);
  const selected = groups.find((group) => group.chatId === query.grup);
  const revise = query.revisi === "1";
  const replace = query.baru === "1" && selected;
  return <>
    <PageTitle title="Preview Telegram" subtitle={formattedWeek(period.start, period.end)} />
    <div className="editor-layout publication-layout">
      <section className="panel detail-panel publication-preview"><h2>Pratinjau pesan</h2>
        <div className="telegram-message"><small>Kalendra Bot</small><h2>{preview.header}</h2>
          {Object.entries(preview.days).map(([day, rows]) => <section key={day}>
            <h3>{formattedDate(day)}</h3>
            {rows?.map((row) => <p key={row.id}>{row.time} · {row.title} · {row.location} · {statusLabels[row.status]}<br />
              <Link className="text-link" href={row.href}>Detail agenda</Link>
              {row.attachments.map((file) => <span key={file.href}> · <Link className="text-link" href={file.href}>{file.name}</Link></span>)}
            </p>)}
          </section>)}
          {!preview.agendaIds.length && <p>Tidak ada agenda pada periode ini.</p>}
        </div>
      </section>
      <section className="panel detail-panel form-stack"><h2>Tujuan pengiriman</h2>
        {groups.length ? <ActionForm label={replace ? "Konfirmasi kirim pesan baru" : revise ? "Perbarui di Telegram" : "Kirim ke Telegram"} action={publishAgenda.bind(null, slug, period.start)}>
          <input type="hidden" name="version" value={preview.version} />
          {replace ? <><input type="hidden" name="replace" value="yes" /><input type="hidden" name="chatId" value={selected.chatId} />
            <p className="notice">Pesan asli tidak tersedia. Pesan baru akan dikirim ke {selected.title}.</p></>
            : <label>Grup Telegram<select required name="chatId" defaultValue={selected?.chatId}><option value="">Pilih grup</option>{groups.map((group) => <option key={group.chatId} value={group.chatId}>{group.title}</option>)}</select></label>}
          <p className="muted">Siapa pun yang memiliki link lampiran aktif dapat membukanya.</p>
        </ActionForm> : <Link className="button primary" href={"/unit/" + slug + "/pengaturan/integrasi/telegram"}>Hubungkan grup Telegram</Link>}
        <div><Link className="button" href={base + "?minggu=" + period.start}>Kembali ke agenda</Link></div>
      </section>
    </div>
  </>;
}
