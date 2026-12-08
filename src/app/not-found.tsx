import Link from "next/link";

export default function NotFound() {
  return <main className="center-page"><section className="panel">
    <h1>Halaman tidak ditemukan</h1>
    <p>Periksa tautan atau kembali ke daftar agenda.</p>
    <Link className="button primary" href="/agenda">Kembali ke agenda</Link>
  </section></main>;
}
