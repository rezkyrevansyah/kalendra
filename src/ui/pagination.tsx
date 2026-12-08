import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pageItems } from "./page-items";

export function Pagination({ page, lastPage, total, pageSize, noun, href, sizes, sizeHref }: {
  page: number; lastPage: number; total: number; pageSize: number; noun: string; href: (page: number) => string;
  // Opsional: pilihan jumlah baris per halaman. `sizeHref` selalu kembali ke halaman pertama.
  sizes?: number[]; sizeHref?: (size: number) => string;
}) {
  const step = (target: number, label: string, icon: React.ReactNode, disabled: boolean) => disabled
    ? <span className="button" aria-disabled="true">{icon}</span>
    : <Link className="button" href={href(target)} aria-label={label} rel={target < page ? "prev" : "next"}>{icon}</Link>;
  return <nav className="pagination" aria-label={`Halaman ${noun}`}>
    <div className="pagination-info">
      <p className="pagination-summary">Menampilkan {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} dari {total} {noun}</p>
      {sizes && sizeHref && <div className="page-size" role="group" aria-label={`Jumlah ${noun} per halaman`}><span>Tampilkan</span>
        {sizes.map((size) => size === pageSize
          ? <span key={size} className="button primary" aria-current="true" aria-label={`${size} per halaman, dipilih`}>{size}</span>
          : <Link key={size} className="button" href={sizeHref(size)} aria-label={`${size} per halaman`}>{size}</Link>)}
        <span>per halaman</span></div>}
    </div>
    {lastPage > 1 && <ul className="pagination-pages">
      <li>{step(page - 1, "Halaman sebelumnya", <><ChevronLeft size={16} /><span className="pagination-label">Sebelumnya</span></>, page === 1)}</li>
      {pageItems(page, lastPage).map((item, index) => <li key={item === "gap" ? `gap-${index}` : item}>
        {item === "gap" ? <span className="pagination-gap" aria-hidden>…</span>
          : item === page ? <span className="button primary" aria-current="page" aria-label={`Halaman ${item}, halaman saat ini`}>{item}</span>
            : <Link className="button" href={href(item)} aria-label={`Halaman ${item}`}>{item}</Link>}
      </li>)}
      <li>{step(page + 1, "Halaman berikutnya", <><span className="pagination-label">Berikutnya</span><ChevronRight size={16} /></>, page === lastPage)}</li>
    </ul>}
  </nav>;
}
