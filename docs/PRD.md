# PRD Kalendra

**Versi 0.6 · Draf untuk pembahasan dan pilot**

## 1. Ringkasan proyek

Kalendra (Kanal Elektronik Jadwal dan Rencana) adalah aplikasi web internal BAZNAS untuk menyusun agenda, membagikannya ke Telegram, mencatat hasil kegiatan, dan memantau pekerjaan yang muncul dari hasil tersebut. Setiap agenda memiliki satu halaman yang menyimpan jadwal, peserta, lokasi atau link rapat, lampiran, kesimpulan, keputusan, dan tindak lanjut.

Pilot dimulai di **Direktorat Digitalisasi dan IT (DDIT)** karena alur agenda mingguannya sudah diketahui. Aplikasi dirancang agar **BAZNAS daerah** dapat menggunakan alur yang sama dengan format agenda, peserta, dan grup komunikasinya sendiri. Versi pertama mencakup empat integrasi. **Telegram** untuk publikasi agenda dan pembaruan tugas, **Google Calendar** untuk menambahkan jadwal ke kalender pribadi, **Google Maps** untuk membuka lokasi, dan **Jira Cloud** untuk membawa tindak lanjut ke backlog tim yang sudah memakai Jira.

## 2. Masalah dan solusi

| Masalah | Solusi yang ditawarkan |
| --- | --- |
| Admin DDIT menyusun dan memformat agenda secara manual setiap minggu. Kegiatan rutin seperti Daily Scrum dapat ditulis beberapa kali dengan jam, peserta, dan link Meet yang sama. | Admin memakai template agenda, memilih beberapa tanggal sekaligus, dan menghasilkan pesan Telegram dalam format yang sudah dikenal tim. Admin memeriksa preview sebelum mengirim. |
| Kesimpulan rapat sering tersimpan di notes HP masing-masing peserta. Ketika keputusan lama dibutuhkan, tim harus mencari catatan atau bertanya kembali kepada orang yang hadir. | Notulis mencatat kesimpulan dan keputusan di halaman agenda asal. Tim dapat mencari kembali hasilnya berdasarkan judul, kata kunci, direktorat, atau periode. |
| Keputusan rapat perlu diterjemahkan menjadi tugas dengan penanggung jawab dan tenggat. Di DDIT, tugas tertentu juga perlu masuk ke backlog Jira. | Buat tindak lanjut yang terhubung ke agenda. PIC dapat memperbarui status melalui web atau Telegram. Admin dapat membuat issue Jira dari task yang sudah tersimpan, lengkap dengan link balik ke agenda. |
| Admin ingin mengetahui jumlah kegiatan suatu direktorat dalam periode tertentu dan melihat kegiatan mana yang hasilnya sudah tercatat. | Dashboard menampilkan jumlah agenda, status pelaksanaan, kelengkapan hasil, dan progres tindak lanjut berdasarkan direktorat dan rentang tanggal. |

**Dasar kebutuhan.** Contoh agenda mingguan dan catatan rapat yang tersebar berasal dari alur DDIT yang dijelaskan dalam pembahasan proyek. Kebutuhan yang sama di BAZNAS daerah masih perlu diuji melalui satu kegiatan atau rapat rutin di daerah mitra pilot.

## 3. Nilai produk

- **Keputusan rapat bisa ditemukan kembali.** Tim dapat mencari keputusan dan melihat dokumen serta agenda yang melatarbelakanginya. Saat membuka sebuah tugas, PIC dapat kembali ke agenda asal untuk membaca konteksnya.
- **Telegram mendukung kerja dua arah.** Admin mengirim agenda dari web. PIC yang sudah menghubungkan akunnya dapat memperbarui status dari Telegram, lalu koordinator melihat perubahan tersebut di dashboard.
- **Tugas hasil rapat bisa langsung masuk ke alur kerja IT.** Admin dapat membuat issue Jira dengan konteks yang sudah tersedia. Nomor issue tersimpan di web dan issue Jira mempunyai link balik ke agenda.
- **Alurnya dapat digunakan di daerah.** Daerah dapat mengelola agenda dan tindak lanjut dari web. Checklist yang sudah pernah dipakai dapat dibagikan sebagai template untuk disesuaikan dengan PIC dan tenggat setempat.

## 4. Pengguna dan peran

| Pengguna | Kebutuhan utama | Aksi di sistem |
| --- | --- | --- |
| Admin agenda | Menyusun, membagikan, dan merevisi agenda | Mengelola agenda, template, daftar lokasi, peserta, lampiran, dan publikasi ke grup yang sudah terhubung. Admin yang berwenang dapat menghubungkan Jira dan membuat issue. |
| Notulis | Mendokumentasikan hasil kegiatan | Menandai agenda sebagai terlaksana jika diberi akses, mencatat kesimpulan dan keputusan, serta membuat tindak lanjut dari agenda. Peran ini bisa dijalankan oleh admin. |
| PIC atau penanggung jawab | Mengetahui tugas, tenggat, dan konteks keputusan | Membuka agenda terkait serta memperbarui status tugasnya lewat web atau akun Telegram yang terhubung. |
| Koordinator | Melihat kegiatan dan pekerjaan yang perlu ditangani | Membuka rekap direktorat, melihat hasil yang belum dicatat, dan memantau tindak lanjut yang memiliki kendala atau melewati tenggat. |
| Anggota tim dan penerima agenda | Mengetahui jadwal, dokumen, dan hasil yang relevan | Membuka lampiran yang dibagikan melalui link khusus tanpa login. Anggota yang punya akses ke agenda juga dapat melihat detail dan hasil kegiatan serta menambahkan jadwal ke Google Calendar pribadi. |

## 5. Alur utama

```mermaid
flowchart TD
    A[Susun agenda dan lampiran] --> B[Pilih tanggal dan kirim ke Telegram]
    B --> C[Catat hasil pada agenda yang sama]
    C --> D{Ada tindak lanjut?}
    D -->|Ada| E[Tetapkan PIC dan tenggat]
    D -->|Tidak ada| G[Lihat rekap dan riwayat agenda]
    E --> F[Perbarui status tugas]
    F --> G
    E -->|Opsional| H[Buat issue di Jira]
    H --> F
```

### 5.1 Menyusun dan membagikan agenda

1. Admin memilih periode agenda dan menambahkan kegiatan baru atau menggunakan template. Admin dapat memilih beberapa tanggal untuk kegiatan berulang dan mengubah jadwal pada satu tanggal jika diperlukan.
2. Admin mengisi judul, tanggal, waktu, lokasi atau link rapat, peserta, dan lampiran jika ada. Admin dapat mencari venue di daftar lokasi tersimpan atau menambahkan lokasi baru beserta link Maps.
3. Admin membuka **Kirim ke Grup Telegram** dari menu Agenda. Pilihan minggu di daftar agenda hanya menyaring tampilan dan tidak menentukan isi pesan. Di halaman ini admin memilih agenda yang dikirim, baik sebagai **rentang tanggal** (dari tanggal sampai tanggal) maupun **tanggal satuan** yang dicentang satu per satu. Sistem menyusun pesan per hari dengan format yang menyerupai agenda DDIT saat ini dan menampilkan pratinjau yang selalu sama dengan isi yang akan dikirim.
4. Admin memilih grup yang sudah terhubung dan menekan **Kirim ke Telegram**. Pesan memuat link detail agenda dan link khusus untuk tiap lampiran yang dibagikan. Penerima dapat membuka lampiran langsung dari pesan tanpa login. Anggota yang punya akses ke detail agenda juga dapat menekan **Tambah ke Google Calendar**.
5. Jika agenda direvisi, admin dapat mengirim lagi kapan saja, baik dengan pilihan tanggal yang sama dari riwayat publikasi (**Kirim lagi**) maupun dari detail agenda. Setiap pengiriman menjadi pesan baru di grup dan tercatat sebagai satu baris riwayat. Pesan lama tidak diubah.

### 5.2 Mencatat hasil kegiatan dan membuat tindak lanjut

1. Admin atau notulis menandai agenda sebagai **Terlaksana**. Selama hasil belum dicatat, agenda tampil dalam daftar **Hasil Belum Dicatat**.
2. Notulis mengisi **Kesimpulan** dan mencatat **Keputusan** jika ada. Catatan disimpan di halaman agenda yang sama dan dapat dicari kembali.
3. Jika ada pekerjaan lanjutan, notulis atau admin membuat task dengan judul, agenda asal, PIC, tenggat, dan hasil yang diharapkan. Jika tidak ada pekerjaan lanjutan, notulis memilih **Tidak ada tindak lanjut**.
4. Jika admin membagikan ringkasan tindak lanjut ke grup, bot menyertakan tombol **Selesai** dan **Ada Kendala**. PIC dapat memperbarui tugasnya dari tombol tersebut atau langsung dari web. Saat ada kendala, PIC dapat memberi keterangan singkat agar koordinator tahu bantuan apa yang diperlukan.

### 5.3 Membuat issue Jira dari tindak lanjut

1. Admin menghubungkan akun Jira Cloud melalui **Hubungkan Jira**. Koneksi mengikuti akses Jira milik akun tersebut.
2. Dari task yang sudah disimpan, admin menekan **Buat Issue di Jira**. Admin memilih site jika tersedia lebih dari satu, board, project jika ada beberapa pilihan, dan assignee yang dapat ditugaskan di project tersebut.
3. Sistem menampilkan judul, deskripsi, dan link agenda yang akan dikirim. Setelah admin mengonfirmasi, sistem membuat issue dan memastikan penempatan di backlog yang dipilih. Penempatan mengikuti filter dan konfigurasi board.
4. Saat issue berhasil dibuat, sistem menyimpan nomor dan link issue pada task lokal. Jika penempatan ke backlog gagal, sistem menampilkan statusnya dan menyediakan percobaan ulang untuk issue yang sama. Jika hasil pembuatan issue belum dapat dipastikan, sistem memeriksa hasilnya sebelum mengirim ulang.
5. Pilot menggunakan satu board Scrum DDIT dengan konfigurasi yang telah diperiksa. Tindak lanjut tetap dapat dibuat dan dikelola dari web ketika Jira belum dihubungkan.

## 6. Fitur dan kriteria penerimaan

### 6.1 Fitur inti

| Fitur | Cakupan versi pertama | Kriteria penerimaan |
| --- | --- | --- |
| Editor dan template agenda | Buat, ubah, dan batalkan agenda. Simpan template yang dapat digunakan kembali untuk kegiatan rutin atau beberapa tanggal. Pilih individu atau grup peserta dari daftar tersimpan. | Admin bisa membuat Daily Scrum untuk tiga hari dari satu template. Koreksi pada satu tanggal hanya mengubah agenda pada tanggal tersebut. |
| Lokasi, rapat daring, dan lampiran | Cari lokasi tersimpan, isi detail ruangan, dan tambahkan link Maps atau link Meet. Unggah dokumen seperti PDF, DOCX, atau XLSX ke storage privat dan bagikan lewat link sistem. | Nama lokasi dan link rapat tampil sesuai isian. Link PDF dari Telegram membuka berkas pada browser yang mendukung PDF tanpa meminta login. Link tidak valid tidak membuka file. |
| Publikasi Telegram | Hubungkan bot ke grup, pilih rentang atau tanggal satuan, lihat pratinjau, dan kirim. Admin boleh mengirim berkali-kali. Rentang dibatasi 62 hari dan pesan tidak boleh melebihi 4.096 karakter Telegram. Simpan riwayat per grup, pilihan tanggal, waktu, dan status pengiriman. | Pesan yang diterima mengelompokkan agenda per hari. Setiap pengiriman menjadi pesan baru dan tercatat di riwayat. Jika gagal, sistem menunjukkan grup dan pengiriman yang perlu ditangani. |
| Hasil agenda dan pencarian | Catat kesimpulan serta keputusan, tampilkan daftar hasil yang belum dicatat, dan cari riwayat agenda. | Agenda terlaksana yang belum memiliki hasil muncul di daftar **Hasil Belum Dicatat**. Setelah hasil disimpan, kata kunci pada keputusan menemukan agenda yang sesuai. |
| Tindak lanjut | Buat task dari agenda atau pilih agenda asal dari halaman tindak lanjut. Simpan PIC, tenggat, status, dan keterangan progres. | PIC dapat membuka agenda asal dari task. Perubahan status yang dikirim oleh PIC berwenang dari Telegram muncul pada task yang sama di web. |
| Rekap periode | Filter direktorat dan rentang tanggal. Tampilkan jumlah kegiatan dan statusnya, kelengkapan hasil agenda, serta progres task terkait. | Angka rekap mengikuti filter yang dipilih dan dapat ditelusuri ke daftar agenda atau task yang dihitung. |

### 6.2 Integrasi dan fitur pendukung

| Fitur | Cakupan versi pertama | Kriteria penerimaan |
| --- | --- | --- |
| Jira Cloud | Buat issue dari tindak lanjut, pilih board dan assignee, lalu simpan nomor issue dan link dua arah. | Issue muncul di backlog board Scrum yang dikonfigurasi, dengan assignee yang dipilih dan link kembali ke agenda. Pengiriman ulang setelah issue tercatat tidak membuat issue kedua. |
| Google Calendar | Dari detail kegiatan, buka formulir Google Calendar dengan judul, jadwal, lokasi, dan link rapat yang tersedia. Anggota memeriksa dan menyimpan sendiri. | Kegiatan dengan jam lengkap membuka formulir yang benar. Kegiatan seharian memakai tanggal yang tepat. Perubahan agenda dapat dilihat dari link web di acara kalender. |
| Google Maps | Tampilkan tombol **Buka di Google Maps** pada agenda luring yang memiliki lokasi. Admin dapat memakai kembali lokasi dan link yang sudah tersimpan. | Tombol membuka lokasi yang disimpan admin atau pencarian berdasarkan nama dan alamat venue. Admin dapat memeriksa link sebelum membagikan agenda. |

**Perluasan setelah pilot.** Uji penggunaan checklist yang dapat disalin antardaerah setelah alur agenda, hasil, dan tindak lanjut berjalan. Daerah penerima dapat menyesuaikan PIC dan tenggat di salinannya. Jika sebuah unit menggunakan WhatsApp, format agenda dari preview dapat disalin untuk dibagikan melalui kanal yang biasa mereka pakai.

## 7. User stories

| ID | Sebagai | Saya ingin | Supaya |
| --- | --- | --- | --- |
| US-01 | Admin agenda | Menggunakan template dan memilih beberapa tanggal sekaligus | Saya bisa menyusun agenda rutin tanpa mengisi ulang detail yang sama. |
| US-02 | Admin agenda | Mencari venue tersimpan dan melampirkan dokumen saat menyusun agenda | Peserta dapat menemukan lokasi di detail agenda dan membuka berkas langsung dari pesan Telegram. |
| US-03 | Admin agenda | Memilih rentang atau tanggal agenda, memeriksa pratinjau, memilih grup, dan mengirim agenda dari web, termasuk mengirim ulang | Saya bisa membagikan jadwal yang rapi dan mengirim informasi terbaru saat jadwal berubah. |
| US-04 | Anggota tim | Membuka agenda dari Telegram dan menyimpan kegiatan ke Google Calendar | Saya bisa menemukan detail kegiatan dan memasukkannya ke kalender sendiri. |
| US-05 | Notulis | Mencatat kesimpulan dan keputusan di agenda yang sudah terlaksana | Tim dapat merujuk kembali pada hasil kegiatan yang tepat. |
| US-06 | Anggota tim | Mencari keputusan lama dengan kata kunci | Saya bisa menemukan kembali kesepakatan tanpa menelusuri catatan pribadi. |
| US-07 | Admin atau notulis | Membuat tindak lanjut yang terhubung ke agenda, lengkap dengan PIC dan tenggat | Setiap pekerjaan punya penanggung jawab, batas waktu, dan konteks yang jelas. |
| US-08 | PIC | Menandai tugas selesai atau melaporkan kendala melalui web atau Telegram | Koordinator mengetahui progres tanpa harus bertanya satu per satu. |
| US-09 | Admin DDIT | Membuat issue Jira dari task lokal dan memilih board serta assignee | Saya bisa membawa hasil rapat ke backlog tim dan kembali ke konteks rapat dari Jira. |
| US-10 | Koordinator | Memfilter rekap berdasarkan direktorat dan periode | Saya bisa mengetahui jumlah kegiatan, hasil yang belum dicatat, dan task yang membutuhkan perhatian. |
| US-11 | Admin daerah | Menyalin checklist yang sudah dipakai unit lain dan mengubah PIC serta tenggatnya | Saya bisa memulai kegiatan serupa dengan langkah kerja yang sudah tersedia. |
| US-12 | Penerima agenda | Membuka link lampiran dari Telegram tanpa login | Saya bisa membaca surat atau bahan rapat langsung dari HP atau komputer. |

## 8. Aturan data dan akses

- **Jadwal dan rekap.** Rekap dihitung berdasarkan tanggal kegiatan. Kegiatan berulang dihitung per tanggal pelaksanaan. Agenda berstatus **Terjadwal**, **Terlaksana**, dan **Batal** ditampilkan terpisah. Perubahan jadwal mengubah tanggal agenda yang sama. Pada hasil rekap, jumlah task selesai dan lewat tenggat dihitung dari task yang terkait dengan agenda pada periode terpilih. Task lewat tenggat berarti tenggat sudah lewat dan task belum selesai.
- **Waktu yang belum pasti.** Format **07.30–Selesai WIB** dapat ditampilkan di Telegram. Jika kegiatan punya jam mulai tanpa jam selesai, pengguna menentukan durasi atau jam selesai saat menyiapkan acara kalender. Kegiatan tanpa jam dapat disimpan sebagai acara seharian setelah pengguna memilih opsi itu.
- **Data yang disimpan.** Sistem menyimpan agenda, hasil, tindak lanjut, lokasi, peserta, riwayat pengiriman, referensi issue Jira, dan metadata lampiran. Berkas disimpan di storage privat.
- **Akses unit.** Detail agenda, hasil, dan task mengikuti hak akses pengguna di web. Hanya admin yang berwenang dapat mengunggah dan mengelola lampiran. PIC yang ditugaskan atau admin berwenang dapat mengubah status task. Admin memilih informasi dan lampiran yang akan dibagikan pada tahap preview.

### 8.1 Akses lampiran melalui link khusus

- **Buka tanpa login.** Setiap lampiran yang dibagikan mendapat URL dari aplikasi dengan token acak yang sulit ditebak. Saat link dibuka, sistem memeriksa token tersebut dan mengarahkan browser ke link baca sementara untuk berkas. Penerima tidak perlu membuat akun, login, atau meminta izin tambahan.
- **Cakupan link.** Satu link hanya membuka satu lampiran. File dan daftar isi storage tidak dapat diakses langsung secara publik. Link yang tidak valid atau sudah dinonaktifkan tidak membuka berkas. Link lampiran tidak memberikan akses ke detail agenda, hasil rapat, task, atau lampiran lain.
- **Tampilan di browser.** Dokumen PDF seperti surat dibuka langsung pada browser yang mendukung penayangan PDF. Untuk format yang tidak didukung browser, file dapat diunduh langsung tanpa login.
- **Penerusan link.** Selama link aktif, siapa pun yang memilikinya bisa membuka lampiran, termasuk penerima pesan terusan. Setelah admin menonaktifkan link aplikasi, sistem berhenti menerbitkan link baca baru. Link baca yang sudah terbit berlaku sampai masa singkatnya habis.

### 8.2 Dokumen infrastruktur

Stack, penyimpanan file, deploy, dan biaya pilot dijelaskan di [infrastructure.md](../infrastructure.md).

## 9. Rincian integrasi pihak ketiga

### 9.1 Telegram · Publikasi agenda dan pembaruan tugas

- **Cara kerja.** Admin menghubungkan bot ke grup tujuan. Jika nama grup diubah di Telegram, admin menekan **Segarkan nama grup** di Pengaturan, Integrasi agar nama di Kalendra ikut berubah. Dari web, admin dapat mengirim pratinjau yang sudah dikonfirmasi untuk rentang atau tanggal pilihannya, lalu mengirim lagi ketika agenda direvisi. Setiap pengiriman menjadi pesan baru dan tidak mengubah pesan sebelumnya. Pesan memuat link detail agenda dan link khusus untuk lampiran yang dibagikan. Link lampiran dapat dibuka tanpa login sesuai aturan pada bagian 8.1. Jika admin membagikan ringkasan tugas, PIC dapat menekan **Selesai** atau **Ada Kendala** di grup dan melihat hasilnya di web.
- **Akses dan data.** PIC menghubungkan akun Telegram dengan akun web satu kali tanpa input nomor HP atau OTP berbayar. Sistem hanya menerima perubahan status dari akun yang berwenang atas task tersebut. Dokumen dan catatan rapat tersimpan di web. Ringkasan yang dibagikan mengikuti informasi yang sudah diperiksa admin pada preview.
- **Saat pengiriman gagal.** Agenda dan task tetap tersimpan. Admin dapat melihat grup yang gagal menerima pesan dan mencoba pengiriman lagi. Jika pesan asli sudah tidak tersedia, sistem meminta admin mengonfirmasi sebelum mengirim pesan baru.
- **Biaya.** Telegram Bot API dapat dipakai dalam batas pengiriman gratis. [Dokumentasi Bot API](https://core.telegram.org/bots/api) · [Batas pengiriman bot](https://core.telegram.org/bots/faq)

### 9.2 Google Calendar · Simpan jadwal pribadi

- **Cara kerja.** Anggota membuka detail agenda dari pesan Telegram atau dari web, lalu menekan **Tambah ke Google Calendar**. Formulir terbuka dengan judul, tanggal dan waktu, lokasi atau link rapat, serta link kembali ke agenda. Anggota memilih kalender dan menekan **Simpan**.
- **Batas versi pertama.** Aplikasi menggunakan link berisi detail acara tanpa meminta akses tulis ke akun Google anggota. Jika jadwal direvisi di web, link agenda tetap menampilkan versi terbaru. Anggota menyesuaikan sendiri acara yang sudah disimpan di kalender pribadi. Aturan untuk kegiatan seharian dan jam selesai yang belum pasti mengikuti bagian 8.
- **Biaya.** Alur ini menggunakan link ke Google Calendar tanpa panggilan ke Calendar API. [Panduan Google Calendar](https://support.google.com/calendar/answer/72143) · [Referensi teknis link Google Calendar](https://github.com/InteractionDesignFoundation/add-event-to-calendar-docs/blob/main/services/google.md)

### 9.3 Google Maps · Buka lokasi kegiatan

- **Cara kerja.** Admin mencari nama venue pada daftar lokasi di web, lalu memilih lokasi yang sudah tersimpan. Untuk venue baru, admin mengisi nama dan alamat serta dapat menempel link Google Maps yang mengarah ke titik lokasi yang tepat. Jika link belum diisi, sistem menyiapkan link pencarian dari nama dan alamat. Anggota menekan **Buka di Google Maps** dari detail agenda.
- **Batas versi pertama dan biaya.** Hasil pencarian di editor berasal dari daftar lokasi sistem. Google Maps dibuka melalui tautan Maps URL yang tidak memerlukan API key. Autocomplete tempat dari Google Places dapat dipertimbangkan setelah pilot. Layanan tersebut memerlukan pengaturan billing tersendiri. [Dokumentasi Maps URLs](https://developers.google.com/maps/documentation/urls/get-started) · [Billing Google Places API](https://developers.google.com/maps/documentation/places/web-service/usage-and-billing)

### 9.4 Jira Cloud · Buat issue dari tindak lanjut

- **Cara kerja.** Admin menghubungkan Jira Cloud melalui OAuth Atlassian. Dari task yang sudah tersimpan, admin memilih board, project jika diperlukan, dan assignee yang dapat ditugaskan di project tersebut. Setelah konfirmasi, sistem membuat issue berisi judul, deskripsi, dan link balik ke agenda. Sistem menyimpan nomor serta link issue pada task lokal.
- **Prasyarat.** Board harus dapat diakses akun Jira yang terhubung. Project, jenis issue, dan status awal yang dipilih perlu memenuhi filter serta konfigurasi backlog. Pilot memakai satu board Scrum DDIT yang telah diperiksa dengan akun yang berwenang membuat dan menugaskan issue.
- **Batas versi pertama.** Alur bergerak dari task di web ke issue Jira. Perubahan status Jira tidak otomatis mengubah rekap web. Task lokal tetap bisa dibuka dan dikelola saat Jira belum terhubung atau sedang gagal. Jika pembuatan issue berhasil tetapi penempatan backlog gagal, sistem menampilkan nomor issue dan menyediakan percobaan ulang untuk langkah yang belum selesai.
- **Biaya.** Jira Cloud Free tersedia hingga 10 pengguna Jira. Integrasi memakai API Jira Cloud dalam batas penggunaan yang berlaku. DDIT juga bisa memakai site Jira Cloud yang sudah tersedia jika aksesnya mendukung. [Paket Jira Cloud](https://www.atlassian.com/software/jira/jira/pricing) · [OAuth Atlassian](https://developer.atlassian.com/cloud/jira/platform/oauth-2-3lo-apps/) · [Jira Issues API](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/) · [Jira Backlog API](https://developer.atlassian.com/cloud/jira/software/rest/api-group-backlog/)

## 10. Rencana sprint pengembangan

**Usulan awal adalah lima sprint, masing-masing dua minggu.** Ini menghasilkan rencana sekitar sepuluh minggu yang perlu disesuaikan dengan kapasitas tim, akses integrasi, dan waktu yang tersedia sebelum lomba. Setiap sprint punya satu tujuan dan menghasilkan alur yang bisa dicoba di lingkungan uji. Pengembangan, pengujian, dan perbaikan berjalan dalam sprint yang sama. [Scrum Guide](https://scrumguides.org/scrum-guide.html)

| Sprint | Tujuan | Fitur dan pekerjaan | Hasil yang diperiksa saat Sprint Review |
| --- | --- | --- | --- |
| **1 · Agenda di web** | Admin bisa menyusun dan membuka agenda mingguan tanpa mengetik ulang kegiatan rutin. | Siapkan database, login, akses per unit, dan data uji. Bangun editor agenda, daftar peserta, template kegiatan, pilihan beberapa tanggal, daftar lokasi, dan link Google Maps. Mulai cek akses bot Telegram dan Jira Cloud pada akun serta board uji. | Admin membuat Daily Scrum untuk tiga hari dari satu template, mengubah jadwal satu hari, dan membuka venue yang dipilih melalui Google Maps. Pengguna unit lain tidak dapat membuka agenda tanpa akses. |
| **2 · Publikasi dan lampiran** | Admin bisa membagikan agenda lengkap dan penerima bisa membuka lampiran dari HP tanpa login. | Tambahkan storage privat, link khusus lampiran, pengaturan grup Telegram, preview, kirim, kirim ulang, dan riwayat pengiriman. Tambahkan link Google Calendar dari detail agenda. | Admin mengirim agenda dengan lampiran ke grup uji dan mengirim ulang setelah ada revisi. Uji link PDF di browser tanpa sesi login, link yang dinonaktifkan, akses langsung ke storage tanpa token, penyimpanan jadwal ke kalender, dan kegagalan pengiriman bot. |
| **3 · Hasil kegiatan dan tindak lanjut** | Tim bisa menemukan kembali keputusan rapat dan menetapkan tugas dari agenda yang sudah terlaksana. | Tambahkan penanda agenda terlaksana, daftar **Hasil Belum Dicatat**, form kesimpulan dan keputusan, pencarian hasil, serta task lokal dengan PIC, tenggat, status, dan link agenda asal. | Notulis mencatat hasil, koordinator menemukannya kembali lewat kata kunci, dan PIC memperbarui task dari web. Uji agenda yang tidak punya tindak lanjut. |
| **4 · Progres Telegram dan rekap** | Koordinator bisa melihat progres tugas dan jumlah kegiatan dari satu dashboard. | Hubungkan akun PIC ke bot. Tambahkan tombol **Selesai** dan **Ada Kendala** pada ringkasan Telegram. Buat filter direktorat serta periode untuk rekap agenda, hasil, dan tindak lanjut. Mulai pilot internal DDIT. | PIC memperbarui task dari HP dan dashboard menampilkan status terbaru. Koordinator mencocokkan angka rekap dengan data uji yang mencakup kegiatan berulang dan batal. Perubahan status hanya diterima dari PIC tugas atau admin yang berwenang. |
| **5 · Jira dan kesiapan pilot lintas unit** | Tim dapat membawa hasil rapat ke backlog Jira dan mencoba alur lengkap pada kegiatan nyata. | Tambahkan OAuth Jira, pemilihan board dan assignee, pembuatan issue, link dua arah, serta penanganan apabila pembuatan atau penempatan issue gagal. Uji regresi alur inti, lanjutkan pilot DDIT, dan siapkan uji coba bersama satu BAZNAS daerah. | Issue muncul di backlog board Scrum yang dikonfigurasi dengan assignee yang dipilih dan link ke agenda asal. Percobaan ulang tidak membuat issue ganda. Admin menjalankan skenario demo lengkap dan mendokumentasikan kesiapan pilot daerah. |

### 10.1 Dependensi dan prioritas jika waktu terbatas

- **Agenda lebih dulu.** Publikasi, lampiran, hasil, dan rekap memerlukan data agenda serta aturan akses yang sudah berjalan. Storage privat dan validasi link lampiran harus siap sebelum link dibagikan ke grup uji.
- **Task lokal sebelum integrasi.** Pembaruan dari Telegram dan pembuatan issue Jira membutuhkan task, PIC, dan agenda asal yang sudah bisa digunakan di web. Mulai pengecekan akses dan konfigurasi Jira pada Sprint 1 agar masalah izin atau filter board diketahui sebelum Sprint 5.
- **Urutan prioritas.** Pertahankan agenda dan lampiran, publikasi Telegram, hasil kegiatan, task lokal, serta rekap dasar. Jika kapasitas tidak cukup, kerjakan Google Calendar dan penyempurnaan tampilan setelah alur inti siap. Jira tetap menjadi target demo bagi DDIT selama akses board uji tersedia. Checklist yang dapat disalin antardaerah tetap menjadi perluasan setelah pilot.

### 10.2 Cara menjalankan sprint

1. **Sprint Planning.** Tetapkan satu tujuan sprint, pilih pekerjaan sesuai kapasitas tim, dan sepakati kriteria penerimaan sebelum implementasi dimulai.
2. **Daily Scrum.** Cek kemajuan terhadap tujuan sprint dan sesuaikan rencana harian saat muncul kendala, misalnya akses board Jira belum tersedia.
3. **Sprint Review.** Peragakan alur yang sudah bisa dipakai kepada admin, notulis, PIC, atau pengguna lain yang relevan. Jadikan masukan mereka sebagai bahan untuk menyesuaikan urutan pekerjaan berikutnya.
4. **Sprint Retrospective.** Pilih satu perbaikan cara kerja yang akan dicoba pada sprint berikutnya.

### 10.3 Definition of Done

Pekerjaan dinyatakan selesai ketika kriteria berikut terpenuhi.

- Alur pengguna memenuhi kriteria penerimaan dan bisa dicoba di lingkungan uji dengan peran yang sesuai.
- Tim sudah memeriksa skenario berhasil, data tidak valid, akses yang ditolak, dan kegagalan layanan eksternal jika relevan. Percobaan ulang tidak menggandakan issue atau pengiriman yang keberhasilannya sudah tercatat.
- Tampilan utama dapat digunakan di desktop dan HP, termasuk pesan Telegram dan link yang dibuka dari HP saat fitur terkait.
- Hak akses data unit telah diperiksa. Lampiran bisa dibuka tanpa login dengan link yang valid dan penyimpanan tetap menolak akses langsung tanpa otorisasi. Token integrasi tersimpan di sisi server untuk fitur yang memakainya.
- Fitur telah ditinjau dan hasil uji singkat dicatat agar anggota tim lain dapat mengulang pengujian.

## 11. Pilot dan ukuran keberhasilan

Mulai dengan satu periode agenda mingguan di DDIT, satu grup Telegram, dan satu board Scrum Jira. Uji dengan admin yang memang menyusun agenda, seorang notulis, dan seorang PIC. Untuk menilai kesiapan penggunaan di Rakernis, ajak satu BAZNAS daerah mencoba alur yang sama pada kegiatan mereka sendiri dan catat bagian yang perlu disesuaikan.

| Yang diukur | Cara mengukurnya |
| --- | --- |
| Waktu menyusun dan membagikan agenda | Bandingkan waktu dari mulai menyusun sampai siap dikirim dengan agenda dan kondisi uji yang sama. |
| Kecepatan menemukan keputusan lama | Berikan pertanyaan yang sama kepada pengguna pada alur lama dan prototipe. Ukur waktu sampai mereka menemukan keputusan yang benar. |
| Kelengkapan pencatatan hasil | Hitung jumlah agenda terlaksana yang memiliki hasil tersimpan, dibagi seluruh agenda terlaksana pada periode pengamatan. |
| Kejelasan tindak lanjut | Periksa berapa task yang memiliki agenda asal, PIC, dan tenggat, lalu amati apakah koordinator dapat menemukan task yang berkendala atau lewat tenggat. |
| Kesiapan penggunaan di daerah | Amati apakah admin daerah dapat membuat agenda, mencatat hasil, dan menugaskan PIC pada kegiatan mereka sendiri. |

### Skenario demo untuk lomba

1. Buat agenda rutin dari template, lampirkan bahan rapat, lalu kirim ke grup Telegram uji.
2. Buka link surat PDF dari pesan Telegram di HP tanpa login. Setelah itu, buka detail agenda sebagai anggota dan tunjukkan opsi Google Calendar.
3. Buka agenda yang sudah terlaksana, catat keputusan, buat tindak lanjut, dan tetapkan PIC.
4. Perbarui progres dari Telegram, lalu tunjukkan status yang sama di web.
5. Buat issue di backlog Jira untuk satu tindak lanjut IT. Buka issue tersebut dan ikuti link kembali ke agenda asal.
6. Pilih periode dan direktorat pada dashboard untuk melihat jumlah kegiatan, hasil yang tercatat, dan tindak lanjut yang perlu ditangani.

## 12. Rujukan teknis tambahan

- Pilihan board dan pengguna yang dapat ditugaskan. [Jira Software Board API](https://developer.atlassian.com/cloud/jira/software/rest/api-group-board/) · [Jira User Search API](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-user-search/)
