# Desain Kalendra

Dokumen pendamping [PRD Kalendra](docs/PRD.md) dan [infrastruktur](infrastructure.md). Dokumen ini mencatat prinsip, token, dan pola antarmuka yang dipakai aplikasi. Acuan visual per layar adalah `kalendra.pen` di Pencil (frame desktop 1360 px dan HP 390 px). Nilai token berasal dari `src/app/globals.css` dan pola komponen dari `src/app/workspace.css`. Bila kode berubah, perbarui dokumen ini.

## Prinsip

- **Tenang dan jelas.** Aplikasi kerja internal untuk admin, notulis, dan PIC. Permukaan putih di atas latar abu keunguan, satu warna aksen, dan hierarki yang ditentukan oleh bobot huruf, bukan dekorasi.
- **Satu agenda, satu halaman.** Jadwal, peserta, lokasi, lampiran, hasil, dan tindak lanjut tampil dalam konteks agenda asal. Setiap tugas menyediakan jalan kembali ke agenda.
- **Desktop dan HP setara.** Admin menyusun agenda di desktop, PIC memperbarui progres dari HP. Tidak ada konten yang melebar keluar halaman pada 390 px.
- **Bahasa Indonesia.** Seluruh teks antarmuka berbahasa Indonesia dengan `lang="id"`. Label singkat, kata kerja di awal untuk tombol, dan hindari dua tanda hubung berurutan.

## Identitas

| Elemen | Berkas | Penggunaan |
| --- | --- | --- |
| Logo Kalendra | `kalendra_logo.png`, `src/app/icon.png` | Sidebar, halaman masuk, favicon. Komponen `KalendraLogo` di `src/ui/brand.tsx`. |
| Logo BAZNAS | `logo_baznas.png` | Halaman masuk dan identitas institusi. Komponen `BaznasLogo`. |

Nama produk ditulis **Kalendra** (Kanal Elektronik Jadwal dan Rencana). Judul halaman memakai pola `Judul · Kalendra`.

## Warna

| Token | Nilai | Penggunaan |
| --- | --- | --- |
| `--primary` | `#47458d` | Tombol utama, tab aktif, tautan, fokus. |
| `--dark` | `#252449` | Hover tombol utama. |
| `--ink` | `#201f33` | Teks utama. |
| `--muted` | `#615f74` | Teks sekunder, label, ikon navigasi. |
| `--line` | `#e6e5ef` | Garis pemisah dan batas kontrol. |
| `--background` | `#f7f7fb` | Latar halaman. |
| `--white` | `#fff` | Panel, sidebar, topbar, kontrol. |
| `--soft` | `#efedf9` | Hover, item aktif, lencana netral, avatar. |
| `--green` | `#176149` | Status berhasil (teks). Latarnya `#e6f4ed`. |
| `--red` | `#a33848` | Aksi berbahaya dan pesan galat. |

Aturan: jangan menambah warna aksen baru tanpa alasan fungsional. Status tidak boleh dibedakan hanya lewat warna, selalu sertakan teks. Kontras teks dan latar minimal 4,5 banding 1.

## Tipografi

Font **Plus Jakarta Sans Variable** (`@fontsource-variable/plus-jakarta-sans`) dengan cadangan `system-ui`. Teks dasar 14 px, bobot 500, tinggi baris 1,45.

| Peran | Ukuran | Bobot |
| --- | --- | --- |
| Judul halaman (`h1`) | 34 px, baris 49 px | 800 |
| Judul bagian (`h2`) | 18 px, baris 26 px | 800 |
| Label form dan tombol | 13 px | 700 sampai 800 |
| Teks isi | 14 px | 500 |
| Keterangan, lencana, breadcrumb | 11 sampai 12 px | 600 sampai 800 |

Teks panjang memakai `overflow-wrap: anywhere` agar judul agenda tidak merusak tata letak.

## Bentuk dan jarak

- **Radius.** Panel dan tabel 14 px. Tombol, input, dan dropdown 8 px. Item menu kecil 5 px. Lencana status 13 px (pil). Avatar bulat.
- **Elevasi.** Hampir datar. Batas dibuat dengan `inset box-shadow` 1 px `--line`. Bayangan hanya untuk panel melayang seperti dropdown.
- **Jarak.** Kelipatan 4 px. Celah antarbagian 22 px (16 px pada HP), padding panel 22 px, padding konten 28 px atas dan 32 px samping (16 px pada HP). Lebar konten maksimum 1550 px.
- **Area sentuh.** Tombol dan input minimal 42 sampai 44 px.

## Tata letak

```
Desktop (lebar > 760 px)                 HP (lebar <= 760 px)
+----------+---------------------+       +-----------------------+
| Sidebar  | Topbar 64 px        |       | Header + menu (details)|
| 224 px   +---------------------+       +-----------------------+
| sticky   | Konten              |       | Konten satu kolom      |
|          | (maks. 1550 px)     |       | Daftar berbentuk baris |
+----------+---------------------+       +-----------------------+
```

- **Kerangka.** `.app-shell` berupa grid 224 px dan sisa lebar. Sidebar sticky setinggi layar, berisi lencana unit, menu, dan menu akun.
- **Navigasi utama.** Ringkasan, Agenda, Hasil kegiatan, Tindak lanjut, Rekap, Pengaturan (ikon `lucide-react`, 18 px). Item aktif memakai `aria-current="page"`. Topbar hanya memuat breadcrumb. Pencarian keputusan ada di halaman Hasil kegiatan, dan **Perlu perhatian** tampil sebagai panel di Ringkasan.
- **Breakpoint.** 980 px (tablet), 760 px (sidebar dan topbar diganti menu HP), 600, 400, dan 350 px untuk penyesuaian kecil.
- **Halaman terfokus.** Form buat atau ubah memakai lebar maksimum 650 px. Editor agenda memakai dua kolom (2,14 banding 1) dengan panel samping untuk ringkasan dan aksi.

## Komponen

| Komponen | Kelas | Catatan |
| --- | --- | --- |
| Tombol | `.button`, `.primary`, `.subtle`, `.danger`, `.icon-button` | Satu tombol utama per tampilan. Putih berbatas untuk aksi biasa. |
| Tautan | `.text-link`, `.back-link` | Ungu, bobot 800, garis bawah saat hover. |
| Panel | `.panel` | Putih, radius 14 px, batas 1 px. |
| Tab | `.tabs`, `.tabbed-header` | Garis bawah 2 px pada tab aktif. Dipakai di pengaturan dan detail agenda. |
| Tabel | `.table-wrap`, `src/ui/scroll-table.tsx` | Dapat digeser horizontal pada HP. Baris dipisah garis tipis. |
| Baris daftar | `.detail-row`, `.mobile-row` | Pengganti tabel pada HP, minimal 64 px. |
| Lencana status | `.status`, `.status-terlaksana`, `.status-aktif`, `.status-batal` | Pil 26 px. Terjadwal netral ungu, terlaksana hijau, batal abu. |
| Paginasi | `.pagination`, `src/ui/pagination.tsx` | Tombol bernomor dengan Sebelumnya dan Berikutnya (nonaktif di ujung), halaman aktif berwarna utama, titik untuk celah. Pada layar sempit hanya ikon. |
| Kontrol segmen | `.segmented` | Pilihan dua cara (misalnya rentang atau satuan) berupa tautan, tanpa JavaScript. |
| Dropdown | `.dropdown-panel` | Maks. 330 px dan tinggi 315 px, dapat digulir. |
| Kosong | `.empty` | Ikon ungu, judul, penjelasan, dan aksi berikutnya. |
| Metrik | `.summary-metrics` | Empat kartu pada desktop. |
| Pemilih tanggal | `src/agenda/date-picker.tsx` | Pilih beberapa tanggal dari minggu berjalan atau kalender. |
| Pratinjau PDF | `src/agenda/pdf-preview.tsx` | Halaman pertama PDF pada detail dan tautan lampiran. |

### Status tugas

| Nilai | Label |
| --- | --- |
| `belum_mulai` | Belum mulai |
| `dikerjakan` | Dikerjakan |
| `kendala` | Ada kendala |
| `selesai` | Selesai |

Tugas yang melewati tenggat dan belum selesai ditandai terlambat dan muncul di **Perlu perhatian**.

### Peran

Admin agenda, Notulis, PIC, Koordinator, Anggota (`src/auth/roles.ts`). Kontrol yang tidak boleh dipakai pengguna disembunyikan atau dinonaktifkan, dan server tetap memeriksa hak akses.

## Pola interaksi

- **Buat agenda.** Tombol **Buat agenda** selalu terlihat. Template mengisi detail, beberapa tanggal dipilih sekaligus, dan tiap tanggal disimpan sebagai agenda terpisah. Durasi 30, 60, atau 90 menit mengisi jam selesai.
- **Isian tidak hilang.** Menambah lokasi atau peserta di tab baru lalu memuat ulang pilihan tidak menghapus isian, tanggal, dan lampiran di form. Tombol simpan tetap terlihat saat form digulir di HP.
- **Kembali ke asal.** Setelah masuk, pengguna diarahkan ke tujuan semula (`src/auth/return-path.ts`). Halaman tugas dan hasil menyediakan tautan ke agenda asal.
- **Umpan balik.** Aksi form memakai `src/ui/action-form.tsx`: tombol dinonaktifkan dan berlabel "Memproses…" saat diproses, pesan galat tampil di atas tombol dengan `role="alert"`.
- **Garis pemuatan.** Garis 3 px di tepi atas layar muncul saat pengguna berpindah halaman lewat tautan internal. Garis merayap hingga sekitar 90 persen, penuh saat halaman siap, lalu memudar. Gradasi memakai `--primary` ke ungu muda dan hijau mint dengan kepala bercahaya. Animasi dimatikan pada `prefers-reduced-motion`. Kode ada di `src/ui/route-progress.tsx` dan `src/app/progress.css`.
- **Kirim ke Grup Telegram.** Tombol di menu Agenda membuka halaman sendiri. Pilihan minggu di daftar agenda hanya filter tampilan. Di halaman kirim, admin memilih **Rentang tanggal** (dari, sampai, dan pilihan cepat Hari ini, Minggu ini, Minggu depan) atau **Pilih tanggal satuan** (daftar tanggal yang punya agenda, dapat dicentang). Pilihan tersimpan di URL dan pratinjau pesan selalu sama dengan yang dikirim. Admin boleh mengirim berkali-kali: setiap kirim menjadi pesan baru dan tercatat di riwayat publikasi dengan tautan **Kirim lagi**.
- **Ubah dari daftar.** Admin melihat tombol **Ubah** pada setiap agenda yang masih terjadwal, di tabel desktop maupun daftar HP.
- **Tautan lampiran.** Satu tautan membuka satu lampiran tanpa login. Admin dapat menyalin dan menonaktifkannya. Tautan nonaktif menampilkan halaman penjelasan, bukan galat teknis.

## Aksesibilitas

- Fokus terlihat: outline 2 px `--primary` dengan offset 3 px.
- Menu HP memakai `details` dan `summary` berlabel. Toggle kata sandi dapat dioperasikan dengan keyboard.
- Mendukung `forced-colors: active`.
- Navigasi memakai landmark `nav` berlabel, halaman aktif memakai `aria-current`.
- Ikon dekoratif memakai `aria-hidden`. Tombol ikon wajib punya `aria-label`.

## Pesan Telegram

Antarmuka kedua Kalendra adalah bot Telegram (lihat [rencana chatbot](docs/PLAN_CHATBOT_TELEGRAM.md)). Pesan agenda memakai tanggal dan jam WIB, judul, lokasi, serta tautan ke agenda. Tombol inline dipakai untuk progres tugas dan konfirmasi, dan konfirmasi status berlaku satu kali selama 15 menit.

## Menjaga konsistensi

- Pakai token di `:root`, jangan menulis ulang warna heksadesimal di komponen baru.
- Tambah gaya ke berkas CSS yang sesuai (`globals.css`, `workspace.css`, `login.css`, `attachments.css`, `sprints.css`) dan jaga tiap berkas di bawah 500 baris.
- Uji layar baru pada 1360 px dan 390 px, dengan data uji dan Neon development.
