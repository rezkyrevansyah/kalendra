"use client";

import { useRef, useState } from "react";
import { ChevronRight, FileText, Upload } from "lucide-react";
import { requestAttachmentUpload } from "./attachment-actions";
import { attachmentAccept, attachmentDescription, maxNewAttachments } from "./attachment-info";

export type EditorAttachment = { id: string; name: string; size: number; href?: string };

export function AttachmentPicker({ slug, existing, busy, onBusy, inputName = "attachmentFileId" }: {
  slug: string; existing: EditorAttachment[]; busy: boolean; onBusy: (value: boolean) => void; inputName?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [added, setAdded] = useState<EditorAttachment[]>([]);
  const [error, setError] = useState("");

  async function upload(file?: File) {
    if (!file || busy || added.length >= maxNewAttachments) return;
    onBusy(true);
    setError("");
    try {
      const signed = await requestAttachmentUpload(slug, { name: file.name, size: file.size });
      if ("error" in signed) {
        setError(signed.error ?? "Unggahan belum berhasil.");
        return;
      }
      const result = await fetch(signed.uploadUrl, { method: "PUT", headers: { "Content-Type": signed.contentType }, body: file });
      if (!result.ok) throw new Error("Unggahan gagal.");
      setAdded((current) => [...current, { id: signed.id, name: signed.name, size: signed.size }]);
    } catch {
      setError("Berkas belum terunggah. Coba lagi.");
    } finally {
      onBusy(false);
    }
  }

  return <>
    <h2>Lampiran</h2>
    <div className="attachment-picker-rows" hidden={!existing.length && !added.length}>
      {[...existing, ...added].map(({ id, name, size, href }) => <div key={id} className="attachment-picker-row">
        {href ? <a className="detail-row" href={href} target="_blank" rel="noreferrer">
          <span className="detail-icon"><FileText size={17} /></span><span><strong>{name}</strong><small>{attachmentDescription(name, size)}</small></span><ChevronRight size={16} />
        </a> : <div className="detail-row"><span className="detail-icon"><FileText size={17} /></span>
          <span><strong>{name}</strong><small>{attachmentDescription(name, size)}</small></span></div>}
        {!href && <><input type="hidden" name={inputName} value={id} />
          <details className="dropdown attachment-file-actions">
            <summary className="icon-button" aria-label={`Aksi lampiran ${name}`}><ChevronRight size={16} /></summary>
            <div className="dropdown-panel"><button type="button"
              onClick={() => setAdded((current) => current.filter((item) => item.id !== id))}>Lepas lampiran</button></div>
          </details></>}
      </div>)}
    </div>
    <input ref={input} type="file" hidden aria-label="Pilih berkas lampiran" accept={attachmentAccept} onChange={(event) => {
      void upload(event.currentTarget.files?.[0]);
      event.currentTarget.value = "";
    }} />
    <button className="button" type="button" disabled={busy || added.length >= maxNewAttachments} onClick={() => input.current?.click()}>
      <Upload size={16} />{busy ? "Mengunggah…" : "Unggah berkas"}
    </button>
    {error && <p className="form-error" role="alert">{error}</p>}
  </>;
}
