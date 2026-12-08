# Kalendra

Aplikasi internal BAZNAS untuk agenda dan tindak lanjut. Dokumentasi: [PRD](docs/PRD.md), [desain](design.md), [infrastruktur](infrastructure.md), [handoff pilot](docs/HANDOFF.md), dan [rencana chatbot Telegram](docs/PLAN_CHATBOT_TELEGRAM.md).

## Pengembangan lokal

1. Gunakan Node.js 24 dan jalankan `npm ci`.
2. Salin `.env.example` ke `.env.local`. Isi `DATABASE_URL` dengan koneksi pooled untuk aplikasi. Isi `DATABASE_URL_UNPOOLED` dengan koneksi langsung untuk migrasi. Gunakan branch pengembangan yang sama untuk kedua koneksi dan `NEON_AUTH_BASE_URL`. Buat `NEON_AUTH_COOKIE_SECRET` dengan `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`.
3. Tinjau SQL di `drizzle/` lalu jalankan `npm run db:migrate` terhadap branch pengembangan.
4. Jalankan `npm run dev` dan buka [Kalendra lokal](http://localhost:3000).

Login menggunakan akun Neon Auth. Untuk memberi akses kepada akun yang sudah ada di branch tersebut, jalankan `npm run db:member -- nama@contoh.test ddit "Direktorat Digitalisasi & IT" admin`. Perintah ini membuat unit bila diperlukan dan menetapkan peran akun tersebut. Pendaftaran mandiri aplikasi ditutup. Pada lingkungan uji yang sudah disiapkan, kredensial akun demo tersimpan di `.env.demo.local`.

## Lingkungan deployment

| Lingkungan | Sumber konfigurasi | Branch Neon |
| --- | --- | --- |
| Lokal | `.env.local` | `development` |
| Vercel Preview | Environment Variables dengan target Preview | `development` |
| Vercel Production | Environment Variables dengan target Production | `main` |

Untuk rilis Production, jalankan `npx vercel deploy --prod` dari workspace yang terhubung ke project `kalendra-ddit-pilot`. Akun dan keanggotaan DDIT Production dikelola di `main`. Bot Telegram, Jira, dan Gemini uji dikonfigurasi pada Preview.

## Pemeriksaan

- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run build`

Sprint 1 mencakup login, akses lintas unit, agenda mingguan, template dan pembuatan beberapa tanggal, daftar peserta, venue, serta tautan Maps. Sprint 2 menambahkan lampiran, publikasi Telegram, dan Google Calendar.

Untuk menguji lampiran, buat bucket privat `kalendra-lampiran` pada branch Neon yang sama dengan database pengembangan. Isi pengaturan bucket dan kredensial Object Storage dari `.env.example` di `.env.local`. Jalankan migrasi sebelum membuka agenda. Unggahan langsung menerima PDF, DOCX, dan XLSX hingga 20 MB per berkas.

## Integrasi uji DDIT

- Telegram memakai token bot uji, username bot, dan secret webhook dari sisi server. Dari **Pengaturan → Integrasi**, buat kode koneksi, kirim perintah yang ditampilkan ke grup uji, lalu verifikasi. Jalankan `npm run telegram:local` di terminal terpisah untuk menerima aksi PIC saat aplikasi berjalan lokal. Dari **Akun saya**, hubungkan akun Telegram dan tekan Mulai pada chat bot.
- Terapkan migrasi sebelum menerima update bot. Jalankan `npm run telegram:local -- commands` untuk mendaftarkan menu chat pribadi. Isi `GEMINI_API_KEY` di server untuk pertanyaan bebas. Command dan tombol tetap tersedia bila Gemini gagal.
- Untuk lingkungan uji dengan HTTPS publik, isi `APP_BASE_URL` dengan origin aplikasi lalu daftarkan webhook melalui `npm run telegram:local -- register` menggunakan konfigurasi lingkungan tersebut. Origin publik juga dipakai untuk link ke agenda dan lampiran dari Telegram.
- Jira memerlukan aplikasi Atlassian OAuth 2.0 dengan callback `/api/jira/callback` pada origin Kalendra, Client ID, dan Client Secret sisi server. Gunakan `http://localhost:3000/api/jira/callback` untuk uji lokal. Aktifkan scope yang digunakan di `src/jira/oauth.ts`, hubungkan akun dari **Pengaturan → Integrasi**, lalu pilih site, board Scrum, project, jenis issue, dan assignee pada task uji.
- Bacaan Jira dari chatbot pilot memakai site `kalendra-uji.atlassian.net`, project `KUJ`, dan board `2`. Admin pemilik otorisasi Jira menghubungkan akun Telegram dari **Akun saya**. Untuk koneksi Jira lama, admin memilih **Hubungkan ulang Jira** sekali agar pemilik otorisasi tercatat.
- Pilot DDIT mencakup publikasi Telegram, pencatatan hasil dan tindak lanjut di detail agenda, rekap periode, dan integrasi Jira. Admin memilih tujuan issue Jira sekali di Pengaturan, Integrasi.
