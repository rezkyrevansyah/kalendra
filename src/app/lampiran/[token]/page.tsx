import Link from "next/link";
import { connection } from "next/server";
import { Download, FileX, Menu } from "lucide-react";
import { attachmentDescription, attachmentFormat } from "@/agenda/attachment-info";
import { getSharedAttachment } from "@/agenda/attachments";
import { PdfPreview } from "@/agenda/pdf-preview";
import { KalendraLogo } from "@/ui/brand";

export const metadata = {
  title: "Lampiran",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};

export default async function SharedAttachment({ params }: PageProps<"/lampiran/[token]">) {
  await connection();
  const { token } = await params;
  const file = await getSharedAttachment(token);
  const path = `/lampiran/${token}/berkas`;
  const label = file && attachmentFormat(file.name)?.[0];

  return <div className="shared-attachment">
    <header><Link href="/masuk" className="brand"><KalendraLogo size={55} />Kalendra</Link>
      <details><summary aria-label="Menu"><Menu size={20} /></summary><Link href="/masuk" className="button">Masuk</Link></details>
    </header>
    {file ? <main className="shared-file">
      <h1>{file.name}</h1><p className="muted">{attachmentDescription(file.name, file.size)}</p>
      <a className="button" href={`${path}?unduh`}><Download size={16} />Unduh {label ?? "berkas"}</a>
      {file.contentType === "application/pdf" && <PdfPreview key={path} path={path} name={file.name} />}
    </main> : <main className="panel attachment-inactive">
      <FileX size={27} /><h1>Link tidak aktif</h1>
      <p className="muted">Minta link baru kepada pengirim jika masih membutuhkan lampiran.</p>
    </main>}
  </div>;
}
