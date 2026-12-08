# Panduan pengembangan Kalendra

<!-- postman-cli:installation:start -->
Postman CLI is installed on this device, and can be used for API Engineering work.
<!-- postman-cli:installation:end -->

## Konteks proyek

Kalendra (Kanal Elektronik Jadwal dan Rencana) adalah aplikasi web internal BAZNAS untuk menyusun agenda, membagikannya melalui Telegram, mencatat hasil kegiatan, dan memantau tindak lanjut. Pilot dimulai di Direktorat Digitalisasi dan IT (DDIT). Pertahankan pengaturan peserta, format agenda, grup komunikasi, dan hak akses per unit agar alurnya dapat digunakan oleh BAZNAS daerah.

- Gunakan [PRD Kalendra](docs/PRD.md) sebagai acuan untuk alur pengguna, aturan akses, prioritas sprint, dan kriteria penerimaan.
- Gunakan [dokumen desain](design.md) untuk token dan pola antarmuka, serta `kalendra.pen` di Pencil sebagai acuan tampilan dan interaksi. Cocokkan implementasi dengan frame desktop dan HP yang relevan. Hubungkan layar ke data dan aturan akses sesuai kebutuhan alurnya.
- Ikuti [dokumen infrastruktur](infrastructure.md) untuk implementasi dan lingkungan uji. Stack yang direncanakan adalah TypeScript, Next.js App Router, Neon PostgreSQL, Neon Object Storage, dan Vercel. Gunakan Drizzle untuk skema dan migrasi database.

## Aturan implementasi

- Periksa keanggotaan unit dan hak akses di server untuk agenda, hasil kegiatan, dan tindak lanjut. Pembaruan status dari web maupun Telegram hanya boleh diterima dari PIC yang ditugaskan atau admin yang berwenang.
- Simpan lampiran di bucket privat. Akses tanpa login menggunakan token yang berlaku untuk satu lampiran. Validasi token sebelum menerbitkan URL baca sementara. Setelah token dinonaktifkan, hentikan penerbitan URL baca baru.
- Simpan agenda dan tindak lanjut secara lokal agar tetap dapat dikelola saat Telegram atau Jira gagal. Gunakan riwayat pengiriman dan referensi issue untuk mencegah duplikasi saat percobaan ulang. Admin boleh mengirim agenda ke Telegram berkali-kali. Setiap pengiriman menjadi pesan baru dengan riwayatnya sendiri.
- Simpan kredensial integrasi di sisi server. Gunakan data contoh, grup Telegram uji, dan board Jira uji untuk verifikasi integrasi.

## Commit dan push

- Tulis pesan commit yang menjelaskan perubahan. Jangan cantumkan atribusi Codex, ChatGPT, atau Claude di judul, isi, atau trailer pesan commit, termasuk `Co-authored-by` dan catatan bahwa perubahan dibuat oleh AI.
- Sebelum push, periksa pesan setiap commit yang akan dikirim dan pastikan semuanya mengikuti aturan di atas.

## Penulisan

- Hindari dua tanda hubung berurutan dalam teks yang ditulis untuk proyek, termasuk pesan commit, dokumentasi, komentar kode, dan teks antarmuka. Gunakan tanda baca yang sesuai. Pertahankan sintaks kode, opsi CLI, dan kutipan literal yang memerlukan karakter tersebut.

## Kualitas kode

- Batasi setiap file kode sumber hingga 500 baris. Saat mendekati batas, pisahkan tanggung jawab yang berbeda ke file baru dengan nama dan batas modul yang jelas agar kode tetap mudah dibaca dan dirawat.
- Ikuti praktik terbaik dan konvensi proyek. Gunakan nama yang menjelaskan maksud, alur yang mudah diikuti, dan abstraksi seperlunya. Pertahankan kualitas dan fungsionalitas sistem. Verifikasi perilaku yang terdampak setelah perubahan.
- Terapkan prinsip SOLID. Beri setiap modul satu tanggung jawab, sediakan titik ekstensi saat dibutuhkan, pastikan implementasi pengganti memenuhi kontrak yang sama, gunakan antarmuka yang fokus, dan arahkan dependensi ke abstraksi pada batas modul yang membutuhkannya.
