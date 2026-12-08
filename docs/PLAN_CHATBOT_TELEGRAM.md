# Rencana AI Chatbot Telegram Kalendra

Status **diimplementasikan dan diuji pada pilot DDIT**. Lihat hasil pemeriksaan pada [handoff](HANDOFF.md).

> **Pembaruan.** Perintah `/tugas`, `/status`, `/batal`, tombol progres tugas di grup, dan konfirmasi perubahan status sudah dihapus karena tindak lanjut kini dicatat di detail agenda Kalendra. Bot tetap melayani agenda, backlog Jira, dan detail issue. Bagian di bawah yang membahas tugas dan status dipertahankan sebagai catatan sejarah pilot.

## Tujuan pilot DDIT

Gunakan bot `@kalendra_ddit_test_bot` untuk membaca agenda Kalendra, melihat tugas yang ditugaskan, menampilkan isu dan backlog Jira, serta memperbarui status tugas Kalendra. Pengguna bisa memakai tombol, slash command, atau kalimat sehari-hari.

Chat interaktif dibuka lewat pesan pribadi. Grup **Kalendra Uji DDIT** tetap menerima publikasi agenda dan ringkasan tugas dengan tombol progres yang sudah ada. Backlog dikirim ke chat pribadi saat diminta. Publikasi backlog ke grup dan pengiriman terjadwal bisa dipertimbangkan setelah pilot.

### Kondisi saat rencana dibuat

- Publikasi Telegram dan revisi pesan yang sama sudah lulus uji langsung di grup uji DDIT.
- OAuth Jira untuk DDIT terhubung ke `kalendra-uji.atlassian.net`. Issue uji `KUJ-1` sudah masuk backlog board Scrum `2`, project `KUJ`.
- `GEMINI_API_KEY` sudah tersedia di `.env.local`. Akses untuk membaca daftar model berhasil dengan HTTP 200. Pemanggilan fungsi dari chatbot masih perlu diuji saat implementasi.
- Pairing akun Telegram, pembaruan progres, dan penerima update lokal sudah tersedia. Perubahan progres lewat tombol grup sudah lulus simulasi dan masih perlu uji langsung dengan akun PIC.
- Pilot menggunakan data contoh dan Neon `development`. Webhook HTTPS belum aktif saat rencana ini dibuat.

Lihat [handoff pilot DDIT](HANDOFF.md) dan [PRD Kalendra](PRD.md) untuk hasil pengujian dan aturan akses yang berlaku.

## Antarmuka chat pribadi

Pesan pembuka untuk akun yang sudah tertaut.

> Halo. Saya bisa menampilkan agenda DDIT, membaca backlog Jira, dan membantu memperbarui status tugas Kalendra. Pilih menu atau ketik pertanyaan, misalnya “Agenda besok apa aja?”

| Tombol | Command | Hasil |
| --- | --- | --- |
| Buka menu | `/start` | Tampilkan menu. Akun yang belum tertaut mendapat tombol **Hubungkan akun Kalendra**. Tautan pairing `/start <kode>` yang sudah ada tetap memproses kode. |
| Lihat agenda | `/agenda` | Tawarkan **Hari ini**, **Besok**, dan **Minggu ini**. Tampilkan tanggal, jam WIB, judul, lokasi, dan tautan agenda. |
| Lihat backlog Jira | `/backlog` | Tampilkan backlog board DDIT. Sediakan filter **Semua**, **Prioritas tinggi**, dan **Belum ditugaskan**. |
| Buka issue Jira | `/jira KUJ-1` | Ambil status terkini, prioritas, assignee, dan tautan issue dari Jira. Tanpa nomor issue, berikan contoh pemakaian. |
| Lihat tugas saya | `/tugas` | Tampilkan tugas Kalendra yang ditugaskan ke akun tersebut, beserta tenggat dan status. |
| Ubah status tugas | `/status` | Tawarkan tugas yang boleh diubah, pilihan status, dan konfirmasi. |
| Lihat bantuan | `/bantuan` | Tampilkan daftar command dan contoh kalimat. |
| Batalkan perubahan | `/batal` | Batalkan perubahan status yang masih menunggu konfirmasi. |

Backlog ditampilkan hingga **10 issue per halaman**. Setiap baris memuat nomor issue, judul, status, prioritas, assignee, dan tautan Jira. Urutan awal mengikuti ranking board. **Lihat berikutnya** melanjutkan filter yang sama dan memperbarui pesan yang sama. Jika daftar sudah habis, tampilkan pilihan untuk kembali ke menu atau mengganti filter. [Jira Backlog API](https://developer.atlassian.com/cloud/jira/software/rest/api-group-board/#api-rest-software-1-0-board-boardid-backlog-get)

### Contoh kalimat bebas

- “Agenda DDIT besok apa aja?”
- “Kirim backlog Jira DDIT.”
- “Tampilkan bug prioritas tinggi yang belum ditugaskan.”
- “Status KUJ-1 sekarang apa?”
- “Tandai tugas Periksa ringkasan sebagai selesai.”

### Aturan balasan

Setiap pesan pengguna yang masuk ke chat pribadi mendapat hasil, satu pertanyaan klarifikasi, atau panduan singkat. Tekanan tombol mendapat umpan balik, termasuk saat tombol sudah dipakai atau kedaluwarsa. Saat mengambil data lebih lama, bot dapat menampilkan indikator mengetik. Pengiriman ulang update oleh Telegram tidak menghasilkan balasan atau perubahan status ganda.

| Situasi | Balasan atau tindakan |
| --- | --- |
| Akun belum tertaut | “Hubungkan akun Kalendra untuk melihat agenda dan tugas DDIT.” Tampilkan **Hubungkan akun Kalendra**. |
| Filter backlog kosong | “Tidak ada issue prioritas tinggi di backlog DDIT.” Tampilkan **Lihat semua backlog**. |
| Beberapa tugas cocok | Tampilkan pilihan tugas beserta tenggatnya. Pengguna memilih satu sebelum masuk ke konfirmasi. |
| Pengguna meminta perubahan | “Ubah tugas *Periksa ringkasan* dari **Dikerjakan** menjadi **Selesai**?” Tampilkan **Tandai selesai** dan **Batalkan**. Untuk **Ada kendala**, minta keterangan sebelum konfirmasi. |
| Perubahan berhasil | Perbarui pesan konfirmasi menjadi “Status tersimpan sebagai **Selesai**.” Tampilkan **Buka tugas Kalendra**. |
| Status atau izin berubah sebelum konfirmasi | “Status atau akses tugas ini sudah berubah. Buka tugas untuk melihat kondisi terbaru.” |
| Gemini gagal, command tidak dikenal, atau pesan kurang jelas | “Coba ‘Agenda besok’ atau pilih salah satu menu.” Command yang dikenal dan tombol tetap tersedia. |
| Jira tidak merespons | “Backlog Jira belum bisa dimuat.” Tampilkan **Coba lagi**. |
| Pengguna mengirim foto atau stiker | “Ketik pertanyaan atau pilih menu di bawah.” |

[Telegram Bot Features](https://core.telegram.org/bots/features) mendokumentasikan slash command, menu, tombol inline, dan callback.

## Alur backend dan akses

1. Gunakan ulang [handler Telegram](src/telegram/updates.ts), [pairing akun](src/telegram/pairing.ts), dan [webhook](src/app/api/telegram/webhook/route.ts). Proses pairing serta balasan kendala dari tombol grup sebelum menangani chat bebas. Pertahankan verifikasi secret webhook. Pesan biasa di grup tidak memicu jalur chatbot.
2. Temukan akun Kalendra dari ID pengirim Telegram. Periksa keanggotaan unit di server pada setiap aksi. Gunakan fungsi baca yang sudah ada di [data agenda](src/agenda/data.ts) dan [data tindak lanjut](src/follow-up/data.ts).
3. Pada pilot, buka daftar backlog penuh untuk admin DDIT yang identitasnya terikat ke otorisasi Jira pada site uji. Simpan hubungan antara akun Kalendra dan akun yang memberikan otorisasi sebelum membuka daftar ke pengguna lain. Akses Jira anggota lain mengikuti izin akun Jira masing-masing. Batasi permintaan pilot ke site, project, dan board uji saat menggunakan [klien Jira](src/jira/client.ts).
4. Gunakan `GEMINI_API_KEY` di server. Gemini menerjemahkan pesan bebas ke fungsi yang diizinkan dengan parameter terstruktur, seperti membaca agenda, mencari tugas, membaca backlog, atau menyiapkan perubahan status. Backend memeriksa parameter, menjalankan kueri, dan menyusun tampilan dari data sumber. Kirim ke Gemini teks yang diperlukan untuk memahami perintah. Respons agenda dan Jira ditampilkan oleh backend.
5. Tombol perubahan status memakai konfirmasi server yang terikat ke pengirim, tugas, status awal, dan status tujuan. Beri konfirmasi masa berlaku dan pemakaian satu kali. Jalankan kembali pemeriksaan **PIC tugas atau admin unit** sebelum memakai [fungsi pembaruan progres](src/follow-up/write.ts), dengan pencatatan sumber Telegram dan deduplikasi update. Gunakan label yang sudah tersedia di [status tugas](src/follow-up/status.ts).
6. Perubahan status dalam pilot berlaku untuk **tugas Kalendra**. Jira dibaca langsung. Perubahan status issue Jira mengikuti workflow Jira dan dikerjakan sebagai perluasan terpisah.

[Gemini Function Calling](https://ai.google.dev/gemini-api/docs/function-calling) menjelaskan cara model memilih fungsi dan backend menjalankan aksi.

## Urutan implementasi dan kriteria lulus

- [ ] **Menu dan balasan.** Implementasikan command, menu, pairing, bantuan, fallback, dan umpan balik tombol. Daftarkan command melalui Bot API. Lulus ketika `/start`, command salah, akun belum tertaut, dan pesan yang tidak didukung mendapat balasan yang bisa ditindaklanjuti.
- [ ] **Baca data melalui command dan tombol.** Hubungkan agenda, tugas saya, backlog, dan detail issue. Lulus ketika data sesuai sumber, filter dan halaman berikutnya berfungsi, dan akses lintas unit ditolak.
- [ ] **Gemini dan perubahan status.** Jalankan kalimat bebas melalui fungsi yang sama dengan command. Lulus ketika bahasa sehari-hari dan command memberi hasil yang setara, tugas ambigu meminta pilihan, pembaruan PIC tersimpan, dan percobaan ulang atau konfirmasi kedaluwarsa tidak menggandakan perubahan.
- [ ] **Uji pilot DDIT.** Jalankan aplikasi lokal dan `npm run telegram:local` dengan bot uji. Uji sebagai admin, PIC, anggota tanpa izin, dan akun belum tertaut. Uji saat Gemini atau Jira gagal. Pastikan pengiriman, revisi, dan tombol progres grup tetap berfungsi. Jalankan `npm run lint`, `npm run typecheck`, `npm test`, dan `npm run build`. Aktifkan webhook HTTPS setelah lingkungan pilot siap.

Gunakan hanya satu penerima update untuk bot yang sama. Saat uji lokal, gunakan [penerima update yang sudah ada](scripts/telegram-updates.mjs). Saat beralih ke webhook, pastikan URL HTTPS, secret server, dan tujuan deployment pilot benar. [Telegram Bot API](https://core.telegram.org/bots/api#getting-updates)

## Prompt bantuan Claude Chrome

Prompt pertama dipakai setelah chatbot aktif di lingkungan uji. Prompt kedua bersifat opsional jika Jira meminta otorisasi ulang. Codex dapat mendaftarkan slash command lewat [`setMyCommands`](https://core.telegram.org/bots/api#setmycommands), jadi pengaturan BotFather dan pengisian ulang kredensial tidak diperlukan untuk mulai implementasi.

### Prompt 1 · Uji chat, menu, dan tombol

```text
Uji antarmuka chatbot @kalendra_ddit_test_bot lewat Telegram Web setelah Codex mengonfirmasi fitur siap. Gunakan chat pribadi dengan bot dan data contoh DDIT. Jika perlu menautkan akun, minta saya menyelesaikan login atau persetujuan langsung di browser.

1. Jalankan /start. Pastikan menu tampil dan setiap tombol menjelaskan hasil yang akan dibuka.
2. Bandingkan /agenda besok dengan “Agenda besok apa aja?”. Periksa tanggal, jam WIB, dan tautan.
3. Ketik “Kirim backlog DDIT”. Coba filter Prioritas tinggi dan Belum ditugaskan. Jika ada lebih dari satu halaman, tekan Lihat berikutnya. Periksa apakah bot memperbarui pesan yang sama.
4. Buka KUJ-1 dan cocokkan status, assignee, dan tautannya dengan Jira uji.
5. Gunakan satu tugas yang ditandai sebagai tugas uji. Batalkan satu perubahan status. Lalu konfirmasi satu perubahan, tekan tombolnya lagi, dan cek apakah riwayat Kalendra hanya mencatat satu perubahan.
6. Coba command yang salah, satu pertanyaan ambigu, dan satu stiker. Catat apakah setiap input mendapat balasan yang jelas.
7. Periksa apakah teks mudah dibaca, tombol mudah ditemukan, dan langkah berikutnya jelas ketika hasil kosong atau gagal.

Laporkan hasil tiap langkah dengan status lulus, gagal, atau belum diuji. Untuk kegagalan, tulis langkah reproduksi, pesan atau tombol yang dipakai, hasil aktual, hasil yang diharapkan, dan waktu kejadian dalam WIB. Sertakan screenshot yang sudah disamarkan jika membantu. Jangan tampilkan password, token, kode koneksi, atau cookie.
```

### Prompt 2 · Otorisasi ulang Jira bila diminta

```text
Buka Integrasi Kalendra DDIT di http://localhost:3000/unit/ddit/pengaturan/integrasi. Jalankan Hubungkan Jira untuk aplikasi Kalendra Uji dan pilih hanya kalendra-uji.atlassian.net. Jika Atlassian meminta login, MFA, atau persetujuan akun, beri tahu saya di langkah itu.

Jika otorisasi gagal, laporkan halaman, pesan error persis, nama scope yang disebutkan, status HTTP jika terlihat, dan langkah terakhir yang berhasil. Jangan mengubah scope sendiri saat mendiagnosis. Jangan tampilkan client secret, kode OAuth, parameter state, atau cookie.
```

## Hasil pemeriksaan 8 Desember 2026

- Bot Telegram menerima update melalui HTTPS. Uji chat mencakup pairing, menu, pertanyaan agenda lewat Gemini, pembatalan dan konfirmasi status, serta penolakan backlog untuk PIC tanpa peran admin.
- Admin pemilik otorisasi melihat backlog Jira uji, memfilter prioritas tinggi, dan membuka `KUJ-1` dari chat. Filter backlog memperbarui pesan yang sama.
- PIC mencatat kendala lewat balasan pribadi dan menyelesaikan tugas dari tombol grup. Pengiriman ulang update mengembalikan HTTP 204 dengan satu entri riwayat untuk update tersebut.
