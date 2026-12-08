# Infrastruktur Kalendra

Dokumen pendamping [PRD Kalendra](PRD_Agenda_dan_Tindak_Lanjut_BAZNAS.md). Dokumen ini mencatat stack dan cara Kalendra (Kanal Elektronik Jadwal dan Rencana) terhubung ke database, penyimpanan file, serta layanan integrasi.

## Stack

| Bagian | Pilihan | Penggunaan |
| --- | --- | --- |
| Bahasa | **TypeScript** | Digunakan pada frontend dan backend. |
| Framework | **Next.js App Router** | Dashboard dan backend berada dalam satu repo. Route Handlers di runtime Node.js menangani pengiriman serta webhook Telegram, koneksi Jira, dan akses lampiran. |
| Database | **Neon PostgreSQL** | Menyimpan agenda, hasil rapat, tindak lanjut, peserta, riwayat pengiriman, referensi Jira, dan metadata lampiran. |
| ORM | **Drizzle** | Mengakses database dan mengelola migrasi skema. |
| Penyimpanan file | **Neon Object Storage** | Menyimpan dokumen agenda di bucket privat. |
| Hosting | **Vercel** | Menjalankan aplikasi Next.js beserta endpoint backend. |

## Alur lampiran

1. **Unggah.** Backend memeriksa akses admin dan membuat URL unggah sementara untuk satu file. Browser mengirim berkas langsung ke bucket privat Neon. Database menyimpan nama, tipe, ukuran, dan referensi file.
2. **Bagikan.** Telegram menerima URL aplikasi dengan token khusus untuk tiap lampiran. Ketika penerima membukanya, backend memeriksa token tanpa meminta login, lalu mengarahkan browser ke URL baca sementara dari Neon. PDF tampil langsung pada browser yang mendukungnya.
3. **Nonaktifkan.** Setelah admin menonaktifkan URL aplikasi, backend berhenti menerbitkan URL baca baru. URL baca yang sudah terbit berlaku sampai masa berlakunya habis. Satu link hanya membuka satu lampiran.

Unggah langsung menghindari batas **4,5 MB** pada body request Vercel Functions. Aplikasi hanya mengirim instruksi unggah, lalu browser mengirim berkas ke Neon. [Batas Vercel Functions](https://vercel.com/docs/functions/limitations) · [Neon Storage Objects](https://neon.com/docs/storage/objects)

## Koneksi pihak ketiga

| Layanan | Mekanisme |
| --- | --- |
| **Telegram** | Backend mengirim agenda melalui Bot API ke grup yang sudah terhubung. Webhook menerima aksi PIC untuk memperbarui tugas. |
| **Jira Cloud** | Backend memakai OAuth Atlassian untuk menghubungkan akun. Setelah admin mengonfirmasi, backend membuat issue dari tindak lanjut dan menyimpan nomor serta link issue. |
| **Google Calendar** | Detail agenda menghasilkan link yang membuka formulir acara terisi. Pengguna menyimpan acara ke kalender pilihannya. |
| **Google Maps** | Data lokasi menghasilkan link Maps yang membuka venue atau pencarian berdasarkan nama dan alamat. |

## Deploy dan biaya pilot

- Gunakan lingkungan uji Vercel dengan data contoh, grup Telegram uji, dan board Jira uji. Simpan kredensial Neon, token bot, dan kredensial OAuth Jira sebagai environment variables di sisi server.
- **Neon Free** mencakup 1 GB PostgreSQL dan 5 GB Object Storage per proyek. [Harga Neon](https://neon.com/pricing) · [Neon Object Storage](https://neon.com/docs/storage/overview)
- **Vercel Hobby** dapat digunakan untuk demo personal nonkomersial yang memenuhi ketentuan. Untuk penggunaan resmi BAZNAS, gunakan paket Vercel organisasi yang sesuai. [Ketentuan penggunaan Vercel](https://vercel.com/docs/limits/fair-use-guidelines)

## Rujukan implementasi

- Endpoint backend. [Next.js Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers)
- Koneksi ORM ke Neon. [Drizzle untuk Neon](https://orm.drizzle.team/docs/connect-neon)
- Penyimpanan dan penayangan file. [Panduan upload Vercel](https://vercel.com/kb/guide/how-to-upload-and-store-files-with-vercel) · [Penayangan berkas di browser](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Disposition)
