import Link from "next/link";
import { adminWorkspace } from "@/auth/server";
import { agendaPath, listAgendas, statusLabels } from "@/agenda/data";
import { formattedDate } from "@/agenda/dates";
import { PageTitle } from "@/agenda/ui";
import { ActionForm } from "@/ui/action-form";
import { publishAgenda } from "@/telegram/actions";
import { listTelegramGroups, publicationPreview } from "@/telegram/publication";
import { SelectionPanel } from "@/telegram/selection-panel";
import { parseSelection } from "@/telegram/selection";

export const metadata = { title: "Kirim ke Grup Telegram" };

export default async function SendToTelegram({ params, searchParams }: PageProps<"/unit/[slug]/agenda/kirim-telegram">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { unit } = await adminWorkspace(slug);
  const base = agendaPath(slug);
  const path = `${base}/kirim-telegram`;
  const requested = parseSelection({ mode: query.mode, mulai: query.mulai, sampai: query.sampai, tanggal: query.tanggal });

  // Mode satuan menawarkan tanggal yang punya agenda. Tanpa pilihan sebelumnya, semuanya terpilih.
  const days = requested.mode === "satuan"
    ? [...Map.groupBy(await listAgendas(unit.id, { start: requested.start, end: requested.end, q: "" }), ({ agenda }) => agenda.eventDate)]
      .map(([date, rows]) => ({ date, count: rows.length }))
    : [];
  const chosen = new Set(query.saring === "1" ? requested.dates : days.map(({ date }) => date));
  const selection = { ...requested, dates: days.map(({ date }) => date).filter((date) => chosen.has(date)) };

  const [preview, groups] = await Promise.all([publicationPreview(unit, selection), listTelegramGroups(unit.id)]);
  const group = typeof query.grup === "string" ? query.grup : undefined;
  const selected = groups.find((entry) => entry.chatId === group) ?? (groups.length === 1 ? groups[0] : undefined);
  const nothingPicked = selection.mode === "satuan" && !selection.dates.length;

  return <>
    <PageTitle title="Kirim ke Grup Telegram" subtitle="Pilih tanggal agenda, periksa pratinjau, lalu kirim ke grup." />
    <div className="editor-layout publication-layout">
      <div className="editor-main">
        <SelectionPanel path={path} selection={requested} days={days} chosen={chosen} group={group} />
        <section className="panel detail-panel publication-preview" aria-labelledby="judul-pratinjau"><h2 id="judul-pratinjau">Pratinjau pesan</h2>
          <div className="telegram-message"><small>Kalendra Bot</small><h2>{preview.header}</h2>
            {Object.entries(preview.days).map(([day, rows]) => <section key={day}>
              <h3>{formattedDate(day)}</h3>
              {rows?.map((row) => <p key={row.id}>{row.time} · {row.title} · {row.location} · {statusLabels[row.status]}<br />
                <Link className="text-link" href={row.href}>Detail agenda</Link>
                {row.attachments.map((file) => <span key={file.href}> · <Link className="text-link" href={file.href}>{file.name}</Link></span>)}
              </p>)}
            </section>)}
            {!preview.agendaIds.length && <p>{nothingPicked ? "Belum ada tanggal yang dipilih." : "Tidak ada agenda pada pilihan ini."}</p>}
          </div>
        </section>
      </div>
      <section className="panel detail-panel form-stack publication-target"><h2>Tujuan pengiriman</h2>
        <p className="muted">{preview.agendaIds.length} agenda dari {Object.keys(preview.days).length} hari akan dikirim sebagai satu pesan baru. Kamu bisa mengirim lagi kapan saja.</p>
        {preview.tooLong && <p className="error" role="alert">Pesan melebihi batas 4.096 karakter Telegram. Kecilkan rentang atau pilih tanggal tertentu.</p>}
        {groups.length ? <ActionForm label="Kirim ke Telegram" action={publishAgenda.bind(null, slug)}>
          <input type="hidden" name="version" value={preview.version} />
          <input type="hidden" name="mode" value={selection.mode} />
          <input type="hidden" name="mulai" value={requested.start} />
          <input type="hidden" name="sampai" value={requested.end} />
          {selection.dates.map((date) => <input key={date} type="hidden" name="tanggal" value={date} />)}
          <label>Grup Telegram<select required name="chatId" defaultValue={selected?.chatId}><option value="">Pilih grup</option>{groups.map((entry) => <option key={entry.chatId} value={entry.chatId}>{entry.title}</option>)}</select></label>
          <p className="muted">Siapa pun yang memiliki link lampiran aktif dapat membukanya.</p>
        </ActionForm> : <Link className="button primary" href={"/unit/" + slug + "/pengaturan/integrasi/telegram"}>Hubungkan grup Telegram</Link>}
        <div><Link className="button" href={base}>Kembali ke agenda</Link></div>
      </section>
    </div>
  </>;
}
