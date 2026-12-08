import { ActionForm } from "@/ui/action-form";
import type { FormState } from "./actions";

export function CatalogForm({ save, kind, cancelTo, group = false }: { save: (state: FormState, form: FormData) => Promise<FormState>; kind: "lokasi" | "peserta"; cancelTo: string; group?: boolean }) {
  const label = kind === "lokasi" ? "Simpan lokasi" : group ? "Simpan grup" : "Simpan peserta";
  return <ActionForm action={save} label={label} className="form-stack focused-form" cancelTo={cancelTo}><section className="panel form-stack">
    <h2>{kind === "lokasi" ? "Lokasi tersimpan" : group ? "Grup peserta" : "Peserta agenda"}</h2>
    <label>{kind === "lokasi" ? "Nama venue" : group ? "Nama grup" : "Nama peserta"}<input name="name" maxLength={120} required /></label>
    {kind === "lokasi" ? <>
      <label>Alamat<input name="address" maxLength={250} required /></label>
      <label>Link Google Maps (opsional)<input name="mapsUrl" type="url" maxLength={1500} /></label>
    </> : <input type="hidden" name="kind" value={group ? "grup" : "individu"} />}
  </section></ActionForm>;
}
