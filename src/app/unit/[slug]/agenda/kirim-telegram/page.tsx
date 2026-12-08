import Link from "next/link";
import { adminWorkspace } from "@/auth/server";
import { agendaPath, listAgendas } from "@/agenda/data";
import { PageTitle } from "@/agenda/ui";
import { publishAgenda } from "@/telegram/actions";
import { listTelegramGroups, publicationPreview } from "@/telegram/publication";
import { SendForm } from "@/telegram/send-form";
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
  const previewHtml = preview.content.replace(/https?:\/\/[^\s<]+/g, (url) => `<a target="_blank" rel="noreferrer" href="${url}">${url}</a>`);

  return <>
    <PageTitle title="Kirim ke Grup Telegram" subtitle="Pilih tanggal agenda, periksa pratinjau, lalu kirim ke grup." />
    <div className="editor-layout publication-layout">
      <div className="editor-main">
        <SelectionPanel path={path} selection={requested} days={days} chosen={chosen} group={group} />
        <section className="panel detail-panel publication-preview" aria-labelledby="judul-pratinjau"><h2 id="judul-pratinjau">Pratinjau pesan</h2>
          {/* Isi dibuat oleh agendaMessage, yang meng-escape semua teks dinamis dan hanya memakai tag b, i, dan a. */}
          <div className="telegram-message"><small>Kalendra Bot</small>
            <div className="telegram-body" dangerouslySetInnerHTML={{ __html: previewHtml }} />
            {nothingPicked && <p className="muted">Belum ada tanggal yang dipilih.</p>}
          </div>
        </section>
      </div>
      <section className="panel detail-panel form-stack publication-target"><h2>Tujuan pengiriman</h2>
        <p className="muted">{preview.agendaIds.length} agenda dari {preview.dayCount} hari akan dikirim sebagai satu pesan baru. Kamu bisa mengirim lagi kapan saja.</p>
        {preview.tooLong && <p className="error" role="alert">Pesan melebihi batas 4.096 karakter Telegram. Kecilkan rentang atau pilih tanggal tertentu.</p>}
        {groups.length ? <SendForm action={publishAgenda.bind(null, slug)} historyHref={base + "/publikasi"}>
          <input type="hidden" name="version" value={preview.version} />
          <input type="hidden" name="mode" value={selection.mode} />
          <input type="hidden" name="mulai" value={requested.start} />
          <input type="hidden" name="sampai" value={requested.end} />
          {selection.dates.map((date) => <input key={date} type="hidden" name="tanggal" value={date} />)}
          <label>Grup Telegram<select required name="chatId" defaultValue={selected?.chatId}><option value="">Pilih grup</option>{groups.map((entry) => <option key={entry.chatId} value={entry.chatId}>{entry.title}</option>)}</select></label>
          <p className="muted">Siapa pun yang memiliki link lampiran aktif dapat membukanya.</p>
        </SendForm> : <Link className="button primary" href={"/unit/" + slug + "/pengaturan/integrasi/telegram"}>Hubungkan grup Telegram</Link>}
        <div><Link className="button" href={base}>Kembali ke agenda</Link></div>
      </section>
    </div>
  </>;
}
