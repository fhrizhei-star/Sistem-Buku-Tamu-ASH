# PRD: Sistem Formulir Kedatangan Tamu Pondok Pesantren Ash-Shalihin

## 1. Ringkasan Proyek
Website 1 halaman (Single Page Application) untuk mencatat kedatangan tamu di Pondok Pesantren Ash-Shalihin (Sungguminasa, Gowa) secara digital. Tamu dapat memindai QR Code dari HP masing-masing atau mengisi melalui perangkat resepsionis/pos keamanan, lalu data langsung tersimpan ke Google Sheets sebagai basis data.

### Target Teknologi
- **Frontend:** Vite + React + TypeScript + Tailwind CSS
- **Backend / Proxy API:** Vercel Serverless Functions (`/api/tamu`)
- **Basis Data:** Google Sheets (via Google Sheets API v4 dengan Service Account)
- **Hosting & Deployment:** Vercel

---

## 2. Alur Pengguna (User Flow)

### Alur Utama: Tamu Mengisi Lewat HP (Scan QR)
1. Tamu tiba di Pondok Pesantren Ash-Shalihin dan memindai QR Code yang mengarah ke URL website Vercel.
2. Halaman terbuka langsung pada formulir pencatatan tamu tanpa halaman pembuka yang memperlambat pengisian.
3. Kolom **Hari**, **Tanggal**, dan **Jam** otomatis terisi sesuai waktu saat ini (dapat disesuaikan manual oleh petugas bila ada pencatatan susulan).
4. Tamu mengisi identitas diri, asal instansi/departemen, maksud kedatangan, nama penerima tamu, serta kesan/pesan dan keterangan tambahan (opsional).
5. Tamu menekan tombol **Catat Kedatangan**.
6. Sistem memvalidasi kolom wajib di browser:
   - Jika ada kolom wajib yang kosong atau tidak valid, fokus berpindah ke kolom bermasalah pertama dan pesan error teks muncul di bawah kolom terkait.
7. Jika valid, aplikasi mengirim data ke endpoint `/api/tamu` di Vercel:
   - **State Loading:** Tombol kirim dinonaktifkan dan menampilkan status proses (`Menyimpan data kunjungan...`) agar tidak terjadi pengiriman ganda.
   - **State Sukses:** Formulir berganti menjadi kartu konfirmasi kedatangan yang menampilkan ringkasan nama tamu, waktu tercatat, penerima tamu, dan maksud kunjungan. Tersedia tombol **Catat Tamu Berikutnya** untuk mereset form dengan cepat.
   - **State Error:** Jika koneksi putus atau Google Sheets gagal diakses, muncul pesan kendala yang jelas beserta tombol **Coba Kirim Ulang**. Seluruh isian formulir tetap dipertahankan agar tamu tidak perlu mengetik ulang.

### Alur Petugas / Admin Sekolah
- Petugas keamanan atau tata usaha membuka file Google Sheets Ash-Shalihin untuk memantau daftar kunjungan, memfilter berdasarkan tanggal, atau mencetak rekap.
- **Catatan Privasi:** Halaman web ini dirancang **write-only** (hanya menulis data baru ke database, tidak menampilkan tabel data tamu sebelumnya di halaman publik) agar privasi alamat dan keperluan tamu lain tetap terjaga.

---

## 3. Spesifikasi Kolom Formulir & Pemetaan Google Sheets

Urutan kolom pada Google Sheets (`Sheet1`) disusun sesuai kesepakatan akhir (tanpa kolom Tanda Tangan):

| No | Nama Kolom | Tipe Input UI | Wajib / Opsional | Perilaku & Catatan |
|----|------------|---------------|------------------|--------------------|
| 1 | `Hari` | Text input (terisi otomatis) | Wajib | Otomatis dari tanggal (misal: `Jumat`), dapat diedit jika perlu. |
| 2 | `Tanggal` | Date input (`YYYY-MM-DD`, diformat `DD/MM/YYYY` ke Sheets) | Wajib | Terisi otomatis tanggal hari ini. |
| 3 | `Jam` | Time input (`HH:mm`) | Wajib | Terisi otomatis jam saat form dibuka. |
| 4 | `Nama` | Text input | Wajib | Nama lengkap tamu. |
| 5 | `Jabatan` | Text input | Wajib | Jabatan atau peran tamu (misal: Wali Santri, Staf Dinas, Tamu Umum). |
| 6 | `Alamat` | Textarea (2 baris) | Wajib | Alamat domisili atau alamat asal tamu. |
| 7 | `Instansi / Departemen` | Text input | Wajib | Asal sekolah, lembaga, instansi, atau `Pribadi`. |
| 8 | `Maksud Kedatangan` | Textarea (2-3 baris) | Wajib | Keperluan kunjungan di Ash-Shalihin. |
| 9 | `Kesan dan Pesan` | Textarea (2-3 baris) | Opsional | Boleh dikosongkan bila tamu mengisi saat baru tiba. |
| 10 | `Diterima Oleh` | Text input (ketik bebas) | Wajib | Nama ustadz, guru, staf, atau bagian yang menerima tamu. |
| 11 | `Keterangan` | Text input | Opsional | Catatan tambahan bila ada (nomor kartu tamu, pendamping, dll.). |
| 12 | `Timestamp Server` *(sistem)* | ISO Timestamp (otomatis di server) | Otomatis | Dicatat otomatis oleh endpoint `/api/tamu` saat data diterima. |

---

## 4. Arsitektur Teknis & Keamanan

### Vercel Serverless Function (`/api/tamu`)
1. Browser mengirim JSON ke `POST /api/tamu` pada domain yang sama.
2. Vercel Function membaca `GOOGLE_SHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, dan `GOOGLE_PRIVATE_KEY` dari **Vercel Environment Variables** (kredensial aman di server, tidak pernah terekspos ke browser).
3. Server memvalidasi semua kolom wajib dan melakukan sanitasi karakter awal sel (`=`, `+`, `-`, `@`) untuk mencegah *Google Sheets formula injection*.
4. Server menambahkan baris baru ke Google Sheets menggunakan Google Sheets API v4 (atau mode simulasi lokal yang terkonfigurasi jelas bila `.env` belum diisi saat preview lokal) dan mengembalikan status `201 Created` atau pesan error terstruktur.

---

## 5. Arah Desain & Kepatuhan Antislop (Mode: DURING)

### Design Read
- **Konteks:** Halaman formulir pencatatan tamu 1 halaman untuk tamu umum dan petugas Pondok Pesantren Ash-Shalihin (Sungguminasa, Gowa).
- **Dials:** `ENERGY 2` (modern, ramah, tidak kaku) / `RHYTHM 2` (kelompok isian bertahap dengan ritme yang jelas) / `MOTION 3` (**Owner Override atas R-19**: pemilik meminta animasi aktif yang kaya di seluruh bagian formulir dan interaksi, tetap mematuhi `prefers-reduced-motion: reduce` sesuai R-39).
- **Identitas & Palet Warna (diambil dari Logo Resmi Ash-Shalihin):**
  - Warna Inti 1 (Latar Utama): Krem/Putih Hangat (`#F7FAF8` / `#FFFFFF`) agar nyaman dibaca di lobi maupun layar HP di bawah cahaya terang.
  - Warna Inti 2 (Identitas Sekolah): Hijau Zamrud Tua (`#0B6636` dan `#074725`) untuk header, tipografi aksen gelap, dan fokus utama.
  - Warna Aksen (1 aksen terarah): Emas Hangat (`#E6C200` / `#C99A00`) sebagai garis identitas motif dan aksen interaktif yang terinspirasi dari bingkai emas logo.
  - Semua pasangan teks dan latar belakang dihitung dengan rumus kontras WCAG AA (minimal 4.5:1 untuk teks normal, 3:1 untuk teks besar dan batas input sesuai R-25).
- **Logo:** Menggunakan logo resmi `Pondok Pesantren Ash-Shalihin (Sungguminasa - Gowa)` yang dikirim pemilik.
- **Responsivitas Mobile-First (R-03):**
  - Tata letak 1 kolom di HP (`< 640px`), bertransisi rapi ke 2-3 kolom hanya pada pasangan field pendek di tablet/desktop (`>= 640px` / `>= 768px`) tanpa melampaui lebar layar.
  - Target sentuh minimal **44 x 44 px** pada tombol, input, dan kontrol fokus.
  - Ukuran font input minimal `16px` di layar HP untuk mencegah auto-zoom browser mobile, serta `scroll-margin-top` agar input tidak tertutup keyboard layar.
- **Aksesibilitas & UI States (R-27, R-32, R-39):**
  - Setiap input memiliki `<label for>` eksplisit, urutan Tab logis, indikator `:focus-visible` kontras tinggi, `cursor: pointer` pada kontrol aktif, serta state loading, error jaringan, validasi field, dan sukses dengan teks + ikon yang jelas.
