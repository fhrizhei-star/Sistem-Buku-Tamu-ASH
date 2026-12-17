# Panduan Koneksi Google Sheets & Deploy ke Vercel

Dokumen ini menjelaskan langkah menghubungkan formulir Buku Tamu Digital Pondok Pesantren Ash-Shalihin ke Google Sheets dan men-deploy ke Vercel.

## 1. Siapkan Google Sheets
1. Buka Google Sheets dan buat Spreadsheet baru (misalnya: **Buku Tamu Pondok Pesantren Ash-Shalihin**).
2. Pastikan nama tab bawahnya adalah `Sheet1` (atau catat namanya jika diubah).
3. Baris header (`Hari`, `Tanggal`, `Jam`, `Nama`, `Jabatan`, `Alamat`, `Instansi / Departemen`, `Maksud Kedatangan`, `Kesan dan Pesan`, `Diterima Oleh`, `Keterangan`, `Timestamp Server`) akan dibuat **otomatis** oleh sistem pada pengiriman pertama jika baris 1 masih kosong.
4. Salin **Spreadsheet ID** dari URL browser:
   `https://docs.google.com/spreadsheets/d/INI_ADALAH_SPREADSHEET_ID/edit`

## 2. Buat Service Account di Google Cloud Console
1. Buka [Google Cloud Console](https://console.cloud.google.com/) dan buat project baru (misal `buku-tamu-ash-shalihin`).
2. Masuk ke menu **APIs & Services > Library**, cari **Google Sheets API**, lalu klik **Enable**.
3. Masuk ke **IAM & Admin > Service Accounts**, klik **Create Service Account** (beri nama misal `sheets-writer`), lalu **Done**.
4. Klik Service Account yang baru dibuat > tab **Keys** > **Add Key** > **Create new key** > pilih **JSON** > unduh file JSON-nya.
5. Buka file JSON tersebut dan catat dua nilai ini:
   - `client_email` (untuk `GOOGLE_SERVICE_ACCOUNT_EMAIL`)
   - `private_key` (untuk `GOOGLE_PRIVATE_KEY`)

## 3. Bagikan Akses Google Sheets ke Service Account
1. Kembali ke Google Sheets yang sudah dibuat di langkah 1.
2. Klik tombol **Share (Bagikan)** di kanan atas.
3. Masukkan alamat `client_email` dari file JSON tadi, pilih peran **Editor**, lalu klik **Send**.

## 4. Uji di Lokal (Opsional)
1. Salin file `.env.example` menjadi `.env`.
2. Isi `GOOGLE_SHEET_ID`, `GOOGLE_SHEET_NAME`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, dan `GOOGLE_PRIVATE_KEY`.
3. Jalankan `npm run dev`. Jika `.env` belum diisi, formulir tetap dapat dicoba dalam **Mode Pratinjau Lokal** tanpa menulis ke Google Sheets.

## 5. Deploy ke Vercel
1. Push folder proyek ini ke repository GitHub/GitLab/Bitbucket (pastikan file `.env` tidak ikut ter-push; file tersebut hanya di komputer lokal).
2. Buka [Vercel](https://vercel.com/), klik **Add New > Project**, lalu import repository tersebut.
3. Di bagian **Environment Variables**, masukkan 4 variabel berikut:
   - `GOOGLE_SHEET_ID`
   - `GOOGLE_SHEET_NAME` (isi `Sheet1` jika default)
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_PRIVATE_KEY` (salin persis dari JSON, termasuk `-----BEGIN PRIVATE KEY-----...`)
4. Klik **Deploy**. Setelah selesai, cetak QR Code yang mengarah ke URL Vercel Anda untuk diletakkan di pos keamanan atau meja resepsionis pesantren.
