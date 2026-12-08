# Panduan pengembangan Ruang Amil

## Commit dan push

- Tulis pesan commit yang menjelaskan perubahan. Jangan cantumkan atribusi Codex, ChatGPT, atau Claude di judul, isi, atau trailer pesan commit, termasuk `Co-authored-by` dan catatan bahwa perubahan dibuat oleh AI.
- Sebelum push, periksa pesan setiap commit yang akan dikirim dan pastikan semuanya mengikuti aturan di atas.

## Penulisan

- Hindari dua tanda hubung berurutan dalam teks yang ditulis untuk proyek, termasuk pesan commit, dokumentasi, komentar kode, dan teks antarmuka. Gunakan tanda baca yang sesuai. Pertahankan sintaks kode, opsi CLI, dan kutipan literal yang memerlukan karakter tersebut.

## Kualitas kode

- Batasi setiap file kode sumber hingga 500 baris. Saat mendekati batas, pisahkan tanggung jawab yang berbeda ke file baru dengan nama dan batas modul yang jelas agar kode tetap mudah dibaca dan dirawat.
- Ikuti praktik terbaik dan konvensi proyek. Gunakan nama yang menjelaskan maksud, alur yang mudah diikuti, dan abstraksi seperlunya. Pertahankan kualitas dan fungsionalitas sistem. Verifikasi perilaku yang terdampak setelah perubahan.
- Terapkan prinsip SOLID. Beri setiap modul satu tanggung jawab, sediakan titik ekstensi saat dibutuhkan, pastikan implementasi pengganti memenuhi kontrak yang sama, gunakan antarmuka yang fokus, dan arahkan dependensi ke abstraksi pada batas modul yang membutuhkannya.
