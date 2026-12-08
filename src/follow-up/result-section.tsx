import { ActionForm } from "@/ui/action-form";
import { saveResult } from "./actions";
import type { getResult } from "./data";

export function ResultSection({ slug, agendaId, result, canWrite }: {
  slug: string; agendaId: string; result?: Awaited<ReturnType<typeof getResult>>; canWrite: boolean;
}) {
  return <section className="panel detail-panel form-stack" aria-labelledby="judul-hasil"><h2 id="judul-hasil">Hasil kegiatan</h2>
    {canWrite
      ? <ActionForm label="Simpan hasil" action={saveResult.bind(null, slug, agendaId)}>
        <label>Kesimpulan<textarea name="conclusion" rows={5} maxLength={10_000} required defaultValue={result?.conclusion} /></label>
        <label>Keputusan<textarea name="decisions" rows={4} maxLength={10_000} defaultValue={result?.decisions} /></label>
      </ActionForm>
      : result ? <>
        <h3>Kesimpulan</h3><p className="preserve-lines">{result.conclusion}</p>
        {result.decisions && <><h3>Keputusan</h3><p className="preserve-lines">{result.decisions}</p></>}
      </> : <p className="muted">Hasil kegiatan belum dicatat.</p>}
  </section>;
}
