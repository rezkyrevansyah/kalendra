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
| Keputusan rapat perlu diterjemahkan menjadi pekerjaan lanjutan. Di DDIT, pekerjaan tertentu juga perlu masuk ke backlog Jira. | Hasil dan tindak lanjut dicatat langsung di halaman detail agenda. Tindak lanjut berupa catatan, atau issue Jira yang ditugaskan ke anggota Jira dari Kalendra, lengkap dengan link balik ke agenda. |
| Admin ingin mengetahui jumlah kegiatan suatu direktorat dalam periode tertentu dan melihat kegiatan mana yang hasilnya sudah tercatat. | Dashboard menampilkan jumlah agenda, status pelaksanaan, kelengkapan hasil, dan progres tindak lanjut berdasarkan direktorat dan rentang tanggal. |

**Dasar kebutuhan.** Contoh agenda mingguan dan catatan rapat yang tersebar berasal dari alur DDIT yang dijelaskan dalam pembahasan proyek. Kebutuhan yang sama di BAZNAS daerah masih perlu diuji melalui satu kegiatan atau rapat rutin di daerah mitra pilot.

## 3. Nilai produk

- **Keputusan rapat bisa ditemukan kembali.** Tim dapat mencari keputusan dan melihat dokumen serta agenda yang melatarbelakanginya. Hasil dan tindak lanjut berada di halaman agenda yang sama, sehingga konteks rapat selalu tersedia.
- **Telegram mendukung kerja dua arah.** Admin mengirim agenda dari web. PIC yang sudah menghubungkan akunnya dapat memperbarui status dari Telegram, lalu koordinator melihat perubahan tersebut di dashboard.
- **Tindak lanjut hasil rapat bisa langsung masuk ke alur kerja IT.** Dari detail agenda, admin membuat issue Jira dan memilih assignee dari anggota Jira. Nomor issue tersimpan di web dan issue Jira mempunyai link balik ke agenda.
- **Alurnya dapat digunakan di daerah.** Daerah dapat mengelola agenda dan tindak lanjut dari web. Checklist yang sudah pernah dipakai dapat dibagikan sebagai template untuk disesuaikan dengan PIC dan tenggat setempat.

## 4. Pengguna dan peran

| Pengguna | Kebutuhan utama | Aksi di sistem |
| --- | --- | --- |
| Admin agenda | Menyusun, membagikan, dan merevisi agenda | Mengelola agenda, template, daftar lokasi, peserta, lampiran, dan publikasi ke grup yang sudah terhubung. Admin yang berwenang dapat menghubungkan Jira dan membuat issue. |
| Notulis | Mendokumentasikan hasil kegiatan | Menandai agenda sebagai terlaksana jika diberi akses, mencatat kesimpulan dan keputusan, serta menambah catatan tindak lanjut dari halaman detail agenda. Peran ini bisa dijalankan oleh admin. |
| Assignee Jira | Mengerjakan issue hasil rapat | Menerima issue di Jira dengan link kembali ke agenda asal. |
| Koordinator | Melihat kegiatan dan pekerjaan yang perlu ditangani | Membuka rekap direktorat, melihat hasil yang belum dicatat, dan melihat jumlah tindak lanjut dan issue Jira yang dibuat pada periode itu. |
| Anggota tim dan penerima agenda | Mengetahui jadwal, dokumen, dan hasil yang relevan | Membuka lampiran yang dibagikan melalui link khusus tanpa login. Anggota yang punya akses ke agenda juga dapat melihat detail dan hasil kegiatan serta menambahkan jadwal ke Google Calendar pribadi. |

## 5. Alur utama

```mermaid
flowchart TD
    A[Susun agenda dan lampiran] --> B[Pilih tanggal dan kirim ke Telegram]
    B --> C[Catat hasil pada agenda yang sama]
    C --> D{Ada tindak lanjut?}
    D -->|Ada| E[Catat tindak lanjut di detail agenda]
    D -->|Tidak ada| G[Lihat rekap dan riwayat agenda]
    E -->|Catatan| G
    E -->|Opsional| H[Buat issue Jira dan pilih assignee]
    H --> G
```

### 5.1 Menyusun dan membagikan agenda

1. Admin memilih periode agenda dan menambahkan kegiatan baru atau menggunakan template. Admin dapat memilih beberapa tanggal untuk kegiatan berulang dan mengubah jadwal pada satu tanggal jika diperlukan.
2. Admin mengisi judul, tanggal, waktu, lokasi atau link rapat, peserta, dan lampiran jika ada. Admin dapat mencari venue di daftar lokasi tersimpan atau menambahkan lokasi baru beserta link Maps.
3. Admin membuka **Kirim ke Grup Telegram** dari menu Agenda. Pilihan minggu di daftar agenda hanya menyaring tampilan dan tidak menentukan isi pesan. Di halaman ini admin memilih agenda yang dikirim, baik sebagai **rentang tanggal** (dari tanggal sampai tanggal) maupun **tanggal satuan** yang dicentang satu per satu. Sistem menyusun pesan per hari dengan format yang menyerupai agenda DDIT saat ini dan menampilkan pratinjau yang selalu sama dengan isi yang akan dikirim.
4. Admin memilih grup yang sudah terhubung dan menekan **Kirim ke Telegram**. Pesan memuat link detail agenda dan link khusus untuk tiap lampiran yang dibagikan. Penerima dapat membuka lampiran langsung dari pesan tanpa login. Anggota yang punya akses ke detail agenda juga dapat menekan **Tambah ke Google Calendar**.
5. Jika agenda direvisi, admin dapat mengirim lagi kapan saja, baik dengan pilihan tanggal yang sama dari riwayat publikasi (**Kirim lagi**) maupun dari detail agenda. Setiap pengiriman menjadi pesan baru di grup dan tercatat sebagai satu baris riwayat. Pesan lama tidak diubah.

### 5.2 Mencatat hasil kegiatan dan tindak lanjut

Semuanya dilakukan di halaman detail agenda yang sudah terlaksana. Tidak ada menu terpisah untuk hasil maupun tindak lanjut.

1. Admin atau notulis menandai agenda sebagai **Terlaksana**. Selama hasil belum dicatat, agenda dihitung sebagai hasil belum dicatat di Ringkasan dan Rekap.
2. Di panel **Hasil kegiatan**, notulis mengisi **Kesimpulan** dan **Keputusan** jika ada, lalu menyimpan.
3. Di panel **Tindak lanjut**, admin atau notulis menambah **catatan** (judul dan keterangan). Catatan bisa dihapus. Jika tidak ada pekerjaan lanjutan, panel dibiarkan kosong.
4. Admin juga dapat membuat **issue Jira** dari panel yang sama (bagian 5.3). Issue tampil di daftar tindak lanjut dengan nomor, link, dan nama assignee.

### 5.3 Membuat issue Jira dari detail agenda

1. Admin menghubungkan akun Jira Cloud melalui **Hubungkan Jira** di Pengaturan, Integrasi. Koneksi mengikuti akses Jira milik akun tersebut.
2. Di halaman yang sama, admin memilih sekali **tujuan issue**: site, board Scrum, project, dan jenis issue. Pilihan ini dipakai untuk semua issue unit.
3. Di detail agenda terlaksana, admin menekan **Buat issue Jira**, mengisi judul dan deskripsi, lalu memilih **assignee** dari anggota Jira yang dapat ditugaskan di project tersebut. Tombol **Muat** di samping dropdown menyegarkan daftar anggota langsung dari Jira.
4. Sistem membuat issue berisi judul, deskripsi, dan link ke agenda, menugaskannya ke assignee yang dipilih, lalu menempatkannya di backlog board. Nomor dan link issue tersimpan sebagai tindak lanjut agenda.
5. Jika issue berhasil dibuat tetapi penempatan backlog gagal, sistem menampilkan peringatan pada tindak lanjut itu. Jika hasil pembuatan belum dapat dipastikan, tindak lanjut ditandai menunggu konfirmasi dan admin menekan **Periksa hasil** agar sistem mencari issue tersebut sebelum membuat ulang. Catatan tetap bisa dikelola saat Jira belum terhubung.

## 6. Fitur dan kriteria penerimaan

### 6.1 Fitur inti

| Fitur | Cakupan versi pertama | Kriteria penerimaan |
| --- | --- | --- |
| Editor dan template agenda | Buat, ubah, dan batalkan agenda. Simpan template yang dapat digunakan kembali untuk kegiatan rutin atau beberapa tanggal. Pilih individu atau grup peserta dari daftar tersimpan. | Admin bisa membuat Daily Scrum untuk tiga hari dari satu template. Koreksi pada satu tanggal hanya mengubah agenda pada tanggal tersebut. |
| Lokasi, rapat daring, dan lampiran | Cari lokasi tersimpan, isi detail ruangan, dan tambahkan link Maps atau link Meet. Unggah dokumen seperti PDF, DOCX, atau XLSX ke storage privat dan bagikan lewat link sistem. | Nama lokasi dan link rapat tampil sesuai isian. Link PDF dari Telegram membuka berkas pada browser yang mendukung PDF tanpa meminta login. Link tidak valid tidak membuka file. |
| Publikasi Telegram | Hubungkan bot ke grup, pilih rentang atau tanggal satuan, lihat pratinjau, dan kirim. Admin boleh mengirim berkali-kali. Rentang dibatasi 62 hari dan pesan tidak boleh melebihi 4.096 karakter Telegram. Simpan riwayat per grup, pilihan tanggal, waktu, dan status pengiriman. | Pesan yang diterima mengelompokkan agenda per hari. Setiap pengiriman menjadi pesan baru dan tercatat di riwayat. Jika gagal, sistem menunjukkan grup dan pengiriman yang perlu ditangani. |
| Hasil agenda dan pencarian | Catat kesimpulan serta keputusan, tampilkan daftar hasil yang belum dicatat, dan cari riwayat agenda. | Agenda terlaksana yang belum memiliki hasil muncul di daftar **Hasil Belum Dicatat**. Setelah hasil disimpan, kata kunci pada keputusan menemukan agenda yang sesuai. |
| Tindak lanjut | Di detail agenda terlaksana, tambah catatan tindak lanjut atau buat issue Jira. Catatan bisa dihapus. | Tindak lanjut tampil di halaman agenda yang sama, tanpa menu terpisah. Rekap menghitung catatan dan issue Jira per periode. |
| Rekap periode | Filter direktorat dan rentang tanggal. Tampilkan jumlah kegiatan dan statusnya, kelengkapan hasil agenda, serta progres task terkait. | Angka rekap mengikuti filter yang dipilih dan dapat ditelusuri ke daftar agenda atau task yang dihitung. |

### 6.2 Integrasi dan fitur pendukung

| Fitur | Cakupan versi pertama | Kriteria penerimaan |
| --- | --- | --- |
| Jira Cloud | Pilih tujuan issue sekali di Integrasi. Buat issue dari detail agenda dengan assignee dari anggota Jira (tombol **Muat** menyegarkan daftar), lalu simpan nomor dan link issue. | Issue muncul di backlog board Scrum yang dikonfigurasi, dengan assignee yang dipilih dan link kembali ke agenda. Issue yang hasilnya belum pasti diperiksa dulu sebelum dibuat ulang. |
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
| US-07 | Admin atau notulis | Mencatat tindak lanjut langsung di detail agenda | Pekerjaan lanjutan tercatat bersama konteks rapatnya. |
| US-08 | Admin DDIT | Memilih tujuan issue Jira sekali di Integrasi | Anggota tidak perlu memilih board dan project setiap kali membuat issue. |
| US-09 | Admin DDIT | Membuat issue Jira dari detail agenda dan menugaskannya ke anggota Jira | Saya bisa membawa hasil rapat ke backlog tim dan kembali ke konteks rapat dari Jira. |
| US-10 | Koordinator | Memfilter rekap berdasarkan direktorat dan periode | Saya bisa mengetahui jumlah kegiatan, hasil yang belum dicatat, dan task yang membutuhkan perhatian. |
| US-11 | Admin daerah | Menyalin checklist yang sudah dipakai unit lain dan mengubah PIC serta tenggatnya | Saya bisa memulai kegiatan serupa dengan langkah kerja yang sudah tersedia. |
| US-12 | Penerima agenda | Membuka link lampiran dari Telegram tanpa login | Saya bisa membaca surat atau bahan rapat langsung dari HP atau komputer. |

## 8. Aturan data dan akses

- **Jadwal dan rekap.** Rekap dihitung berdasarkan tanggal kegiatan. Kegiatan berulang dihitung per tanggal pelaksanaan. Agenda berstatus **Terjadwal**, **Terlaksana**, dan **Batal** ditampilkan terpisah. Perubahan jadwal mengubah tanggal agenda yang sama. Pada hasil rekap, jumlah task selesai dan lewat tenggat dihitung dari task yang terkait dengan agenda pada periode terpilih. Task lewat tenggat berarti tenggat sudah lewat dan task belum selesai.
- **Waktu yang belum pasti.** Format **07.30–Selesai WIB** dapat ditampilkan di Telegram. Jika kegiatan punya jam mulai tanpa jam selesai, pengguna menentukan durasi atau jam selesai saat menyiapkan acara kalender. Kegiatan tanpa jam dapat disimpan sebagai acara seharian setelah pengguna memilih opsi itu.
- **Data yang disimpan.** Sistem menyimpan agenda, hasil, tindak lanjut, lokasi, peserta, riwayat pengiriman, referensi issue Jira, dan metadata lampiran. Berkas disimpan di storage privat.
- **Akses unit.** Detail agenda, hasil, dan tindak lanjut mengikuti hak akses pengguna di web. Admin dan notulis dapat mencatat hasil dan catatan tindak lanjut. Hanya admin yang berwenang dapat membuat issue Jira, mengunggah, dan mengelola lampiran. Admin memilih informasi dan lampiran yang akan dibagikan pada tahap preview.

### 8.1 Akses lampiran melalui link khusus

- **Buka tanpa login.** Setiap lampiran yang dibagikan mendapat URL dari aplikasi dengan token acak yang sulit ditebak. Saat link dibuka, sistem memeriksa token tersebut dan mengarahkan browser ke link baca sementara untuk berkas. Penerima tidak perlu membuat akun, login, atau meminta izin tambahan.
- **Cakupan link.** Satu link hanya membuka satu lampiran. File dan daftar isi storage tidak dapat diakses langsung secara publik. Link yang tidak valid atau sudah dinonaktifkan tidak membuka berkas. Link lampiran tidak memberikan akses ke detail agenda, hasil rapat, task, atau lampiran lain.
- **Tampilan di browser.** Dokumen PDF seperti surat dibuka langsung pada browser yang mendukung penayangan PDF. Untuk format yang tidak didukung browser, file dapat diunduh langsung tanpa login.
- **Penerusan link.** Selama link aktif, siapa pun yang memilikinya bisa membuka lampiran, termasuk penerima pesan terusan. Setelah admin menonaktifkan link aplikasi, sistem berhenti menerbitkan link baca baru. Link baca yang sudah terbit berlaku sampai masa singkatnya habis.

### 8.2 Dokumen infrastruktur

Stack, penyimpanan file, deploy, dan biaya pilot dijelaskan di [infrastructure.md](../infrastructure.md).

## 9. Rincian integrasi pihak ketiga

### 9.1 Telegram · Publikasi agenda

- **Cara kerja.** Admin menghubungkan bot ke grup tujuan. Jika nama grup diubah di Telegram, admin menekan **Segarkan nama grup** di Pengaturan, Integrasi agar nama di Kalendra ikut berubah. Dari web, admin dapat mengirim pratinjau yang sudah dikonfirmasi untuk rentang atau tanggal pilihannya, lalu mengirim lagi ketika agenda direvisi. Setiap pengiriman menjadi pesan baru dan tidak mengubah pesan sebelumnya. Pesan memuat link detail agenda dan link khusus untuk lampiran yang dibagikan. Link lampiran dapat dibuka tanpa login sesuai aturan pada bagian 8.1.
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

### 9.4 Jira Cloud · Buat issue dari detail agenda

- **Cara kerja.** Admin menghubungkan Jira Cloud melalui OAuth Atlassian dan memilih tujuan issue (site, board, project, jenis issue) sekali di Pengaturan, Integrasi. Dari detail agenda, admin mengisi judul dan deskripsi serta memilih assignee dari anggota Jira. Tombol **Muat** menyegarkan daftar anggota. Setelah konfirmasi, sistem membuat issue berisi judul, deskripsi, dan link balik ke agenda, lalu menyimpan nomor serta link issue sebagai tindak lanjut agenda.
- **Prasyarat.** Board harus dapat diakses akun Jira yang terhubung. Project, jenis issue, dan status awal yang dipilih perlu memenuhi filter serta konfigurasi backlog. Pilot memakai satu board Scrum DDIT yang telah diperiksa dengan akun yang berwenang membuat dan menugaskan issue.
- **Batas versi pertama.** Alur bergerak dari agenda di web ke issue Jira. Perubahan status Jira tidak otomatis mengubah rekap web. Catatan tindak lanjut tetap bisa dikelola saat Jira belum terhubung atau sedang gagal. Jika pembuatan issue berhasil tetapi penempatan backlog gagal, sistem menampilkan peringatan dengan nomor issue. Jika hasil pembuatan belum pasti, admin menekan **Periksa hasil**.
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
3. Buka agenda yang sudah terlaksana, catat hasil dan keputusan, lalu tambah catatan tindak lanjut.
4. Tanyakan agenda dan backlog Jira lewat chat pribadi bot Telegram.
5. Dari detail agenda, buat issue di backlog Jira dan pilih assignee. Buka issue tersebut dan ikuti link kembali ke agenda asal.
6. Pilih periode dan direktorat pada dashboard untuk melihat jumlah kegiatan, hasil yang tercatat, dan tindak lanjut yang perlu ditangani.

## 12. Rujukan teknis tambahan

- Pilihan board dan pengguna yang dapat ditugaskan. [Jira Software Board API](https://developer.atlassian.com/cloud/jira/software/rest/api-group-board/) · [Jira User Search API](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-user-search/)
