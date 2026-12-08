import Link from "next/link";

export function SettingsTabs({ base, active, admin }: { base: string; active: "anggota" | "integrasi" | "akun"; admin: boolean }) {
  return <nav className="tabs" aria-label="Pengaturan">
    <Link aria-current={active === "anggota" ? "page" : undefined} href={base}>Anggota &amp; grup</Link>
    {admin && <Link aria-current={active === "integrasi" ? "page" : undefined} href={`${base}/integrasi`}>Integrasi</Link>}
    <Link aria-current={active === "akun" ? "page" : undefined} href={`${base}/akun`}>Akun saya</Link>
  </nav>;
}
