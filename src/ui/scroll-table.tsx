export function ScrollTable({ label, children, className = "table-wrap" }: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return <div className="table-region">
    <p className="table-scroll-hint">Geser tabel untuk melihat kolom lainnya.</p>
    <div className={className} role="region" aria-label={label} tabIndex={0}>{children}</div>
  </div>;
}
