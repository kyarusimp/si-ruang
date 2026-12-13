# SI-RUANG

Aplikasi mobile peminjaman ruangan Telkom University. Mahasiswa, dosen, dan unit kerja mengajukan peminjaman ruangan, lalu admin gedung/fakultas atau admin pusat/pimpinan memprosesnya.

## Fitur

1. Cek jadwal dan ketersediaan ruangan, lengkap dengan foto dan fasilitas.
2. Ajukan peminjaman dengan surat permohonan (PDF), rekomendasi ruangan pengganti jika jadwal bentrok.
3. Pantau status pengajuan dan batalkan peminjaman.
4. Persetujuan atau penolakan oleh admin gedung/fakultas dan pimpinan.
5. Notifikasi di aplikasi, dengan salinan ke email atau WhatsApp.
6. Kelola data ruangan dan unduh rekap penggunaan (PDF dan Excel).

## Peran pengguna

Peran ditentukan dari domain email.

| Domain email | Peran |
| --- | --- |
| `@student.telkomuniversity.ac.id` | Peminjam (mahasiswa, organisasi) |
| `@telkomuniversity.ac.id` | Peminjam (dosen, pegawai, unit kerja) |
| `@admingedung.telkomuniversity.ac.id` | Admin Gedung/Fakultas |
| `@adminpusat.telkomuniversity.ac.id` | Admin Pusat/Pimpinan |

Akun peminjam dibuat lewat halaman Daftar. Akun admin tidak bisa mendaftar sendiri, dibuat lewat `npm run seed` atau dashboard Supabase.

## Teknologi

React Native (Expo SDK 58), TypeScript, Expo Router, dan Supabase (Postgres, Auth, Storage, Realtime). Versi web di-host di Vercel.

## Menjalankan

```bash
npm install
npx expo start
```

Tanpa file `.env`, aplikasi berjalan dalam mode offline dengan data contoh di perangkat. Pindai QR dengan Expo Go, atau tekan `a` (Android), `i` (iOS), `w` (browser).

## Menyambungkan ke Supabase

1. Buat project di [supabase.com](https://supabase.com), lalu jalankan isi `supabase/schema.sql` di SQL Editor.
2. Salin `.env.example` menjadi `.env`, lalu isi URL project, publishable key, dan secret key dari Project Settings, API Keys.
3. Isi data awal:
   ```bash
   npm run seed
   ```
4. Jalankan ulang aplikasi dengan `npx expo start -c`.

Secret key hanya dipakai untuk `npm run seed`. Jangan dibagikan dan jangan di-commit.

## Notifikasi email dan WhatsApp

Opsional. Notifikasi di aplikasi sudah jalan tanpa langkah tambahan. Untuk salinan ke email (Resend) dan WhatsApp (Fonnte), pasang Edge Function di `supabase/functions/notify`, lalu buat Database Webhook pada tabel `Notifikasi` (Insert) yang memanggil fungsi tersebut.

## Deploy

Versi web: hubungkan repo ke Vercel, lalu isi `EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` di Environment Variables. Pengaturan build sudah ada di `vercel.json`.

APK Android:

```bash
npx eas-cli@latest build -p android --profile preview
```

## Akun contoh

Password semua akun contoh: `siruang2026`. Di layar Masuk, bagian Akses cepat menampilkan akun admin contoh. Akun peminjam contoh antara lain `nazla.harahap@student.telkomuniversity.ac.id`.

## Struktur folder

```
src/app/            layar (Expo Router)
src/components/     komponen UI
src/data/           tipe, aturan bisnis, store, koneksi Supabase
supabase/           skema database dan Edge Function notify
scripts/            skrip pengisi data awal
```