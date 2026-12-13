# SI-RUANG

Aplikasi mobile peminjaman ruangan Telkom University untuk tiga peran: **Peminjam**, **Admin Gedung/Fakultas**, dan **Admin Pusat/Pimpinan**. Isinya mengikuti SKPL SI-RUANG.

## Stack

| Bagian | Teknologi |
| --- | --- |
| Framework | React Native 0.88 + Expo SDK 58 (Android & iOS dari satu kode) |
| Bahasa | TypeScript (strict) |
| Navigasi | Expo Router (berbasis file, `src/app/`) |
| Server | Supabase: Postgres, Auth, Storage, Realtime |
| Mode offline | AsyncStorage di perangkat, dipakai bila `.env` belum diisi |
| File | expo-document-picker (surat PDF), expo-image-picker (foto ruangan), expo-file-system |
| PDF & bagikan | expo-print + expo-sharing (surat permohonan, rekap) |
| UI | Komponen sendiri (`src/components/ui.tsx`), ikon lucide, font Instrument Sans, aksen `#A8282F` |

## Menjalankan

```bash
npm install
npx expo start
```

Tanpa file `.env`, aplikasi berjalan dalam **mode offline**: data contoh disimpan di perangkat. Mode ini cocok untuk demo tanpa internet.

## Menyambungkan ke server (Supabase)

Dengan server, semua HP dan browser memakai data yang sama dan layar ikut berubah saat ada pengajuan atau keputusan baru.

1. **Buat project.** Daftar di [supabase.com](https://supabase.com) lalu klik **New project**. Paket gratis cukup. Pilih region **Southeast Asia (Singapore)**.
2. **Pasang skema.** Buka **SQL Editor → New query**, tempel seluruh isi [`supabase/schema.sql`](supabase/schema.sql), lalu klik **Run**. File ini membuat 18 tabel sesuai Laporan Perancangan Basis Data, aturan akses (RLS), fungsi server, bucket penyimpanan, dan realtime.
3. **Isi `.env`.** Salin `.env.example` menjadi `.env`, lalu isi dari **Project Settings → API Keys**:
   - `EXPO_PUBLIC_SUPABASE_URL`: Project URL
   - `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: publishable key (`sb_publishable_…`)
   - `SUPABASE_SECRET_KEY`: secret key (`sb_secret_…`), **hanya untuk langkah 4**. Jangan dibagikan.
4. **Isi data awal:**
   ```bash
   npm run seed
   ```
   Perintah ini membuat akun contoh beserta perannya, gedung, ruangan, fasilitas, foto, riwayat pengajuan, dan notifikasi.
5. **Jalankan ulang aplikasi** dengan `npx expo start -c`. Tandanya sudah tersambung: di halaman Profil tidak ada lagi tulisan *Reset data contoh*.

Opsional: verifikasi email untuk akun baru aktif secara default. Untuk demo, matikan di **Authentication → Sign In / Providers → Email → Confirm email**.

### Tabel database

Nama tabel, kolom, dan tipe data sama dengan Laporan Perancangan Basis Data (Project #6): `Pengguna`, `Peminjam`, `Mahasiswa`, `DosenPegawai`, `Admin`, `AdminGedungFakultas`, `AdminPusatPimpinan`, `Gedung`, `Ruangan`, `Fasilitas`, `FotoRuangan`, `SlotJadwal`, `Peminjaman`, `SuratPermohonan`, `Persetujuan`, `Notifikasi`, `RekapPenggunaan`, `LogSistem`. Tipe `TINYINT` dan `DATETIME` dibuat sebagai domain karena PostgreSQL tidak memilikinya.

Login mengikuti Use Case Scenario #1 di SKPL: email dan password dicocokkan dengan `Pengguna.password` (hash) lewat fungsi `verifikasiAkun`, role dibaca dengan `bacaRole`, lalu dashboard ditampilkan sesuai role. Pendaftaran peminjam memakai `validasiDataPendaftaran` dan `buatAkunPeminjam`.

Aksi aplikasi memakai fungsi server yang namanya sama dengan operasi di class diagram DPPL: `verifikasiAkun`, `bacaRole` (UC-01), `simpanPengajuan` (UC-04), `periksaBatasPembatalan`, `batalkanPeminjaman` (UC-07), `simpanKeputusan` (UC-08/09), `simpanDataRuangan`, `hapusRuangan` (UC-11), `unduhRekap` (UC-12), `periksaBatasWaktu` (UC-14). Fungsi pendukung di luar use case: `validasiDataPendaftaran` (halaman Daftar Akun), `simpanNomorTelepon`, `simpanKanalNotifikasi`, `tandaiNotifikasiDibaca`.

Pengingat UC-14 (`periksaBatasWaktu`) dijalankan penjadwal pg_cron tiap jam. `schema.sql` memasangnya otomatis bila ekstensi Cron tersedia; kalau belum, aktifkan di **Integrations → Cron** lalu jalankan ulang `schema.sql`. Pengingat juga diperiksa setiap kali admin membuka aplikasi.

Peran admin tidak bisa dipilih sendiri saat daftar. Akun admin dibuat lewat `npm run seed` (lihat `scripts/seed-supabase.ts`), atau dari **Authentication → Add user** dengan email domain admin, lalu **SQL Editor**:

```sql
-- Admin Gedung/Fakultas untuk gedung TULT
update auth.users set raw_app_meta_data = raw_app_meta_data || '{"peran":"AdminGedungFakultas","gedung":"TULT"}'
where email = 'nama@admingedung.telkomuniversity.ac.id';

-- Admin Pusat/Pimpinan
update auth.users set raw_app_meta_data = raw_app_meta_data || '{"peran":"AdminPusatPimpinan","jabatan":"Admin Pusat"}'
where email = 'nama@adminpusat.telkomuniversity.ac.id';
```

Profil admin dibuat otomatis begitu peran di atas cocok dengan domain emailnya.

## Deploy versi web ke Vercel (gratis)

Aplikasi ini bisa dibuka di browser HP atau laptop lewat Vercel (paket Hobby). Pengaturannya sudah ada di [`vercel.json`](vercel.json).

1. Simpan kode ini ke repository GitHub.
2. Di [vercel.com](https://vercel.com), pilih **Add New → Project**, lalu **Import** repository tersebut.
3. Di **Environment Variables**, isi `EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (sama dengan `.env`). **Jangan** isi `SUPABASE_SECRET_KEY` di Vercel.
4. Klik **Deploy**. Setiap kali ada push ke GitHub, Vercel membangun ulang otomatis.
5. Di Supabase, buka **Authentication → URL Configuration**, lalu isi **Site URL** dengan alamat dari Vercel (mis. `https://si-ruang.vercel.app`) supaya tautan email (verifikasi, lupa password) mengarah ke aplikasi.

### Notifikasi Email & WhatsApp (opsional)

Notifikasi di dalam aplikasi sudah jalan tanpa langkah tambahan. Untuk mengirim salinannya ke email atau WhatsApp, pasang fungsi `supabase/functions/notify`. Peminjam memilih kanalnya (Email atau WhatsApp) di **Profil**.

1. **Email (Resend).** Daftar di [resend.com](https://resend.com), buat API key, lalu verifikasi domain pengirim. Tanpa domain sendiri, alamat uji `onboarding@resend.dev` hanya bisa mengirim ke email pemilik akun Resend.
2. **WhatsApp (Fonnte).** Daftar di [fonnte.com](https://fonnte.com), sambungkan nomor WA pengirim dengan memindai QR, lalu salin token perangkat.
3. **Pasang fungsi dan secret** dari folder `si-ruang`:
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref-project-kamu>
   npx supabase secrets set NOTIFY_WEBHOOK_SECRET=<kata-sandi-bebas> RESEND_API_KEY=<re_...> FONNTE_TOKEN=<token> NOTIFY_FROM="SI-RUANG <notifikasi@domainmu.id>"
   npx supabase functions deploy notify --no-verify-jwt
   ```
   `RESEND_API_KEY` atau `FONNTE_TOKEN` boleh dikosongkan kalau salah satu saluran tidak dipakai.
4. **Buat webhook.** Buka **Database → Webhooks → Create a new hook**:
   - Table `Notifikasi`, Events **Insert**
   - Type **Supabase Edge Functions**, function `notify`
   - HTTP header `x-webhook-secret` berisi kata sandi yang sama dengan langkah 3

Setiap notifikasi aplikasi disalin ke kanal pilihan penerima (Email atau WhatsApp) sebagai baris baru di tabel `Notifikasi`, dicoba maksimal 3 kali, lalu hasilnya dicatat di kolom `statusKirim`, `jumlahPercobaan`, dan `waktuKirim`. Kegagalan masuk ke tabel `LogSistem`. Log fungsi ada di **Edge Functions → notify → Logs**.

### Aturan yang dijaga server

Semua aturan ini dicek di database (`supabase/schema.sql`), jadi tetap berlaku walaupun aplikasi diakali:

- Slot yang sudah terpakai (kuliah atau pengajuan aktif) tidak bisa diajukan, termasuk saat dua orang mengajukan bersamaan.
- Kapasitas, jam operasional 07.00–21.00, tanggal yang sudah lewat, dan surat wajib (maks. 2 MB).
- Hanya admin gedung tempat ruangan berada yang bisa memproses pengajuan tingkat gedung. Tingkat universitas hanya oleh pimpinan.
- Penolakan wajib disertai alasan, dan pengajuan tidak bisa diproses dua kali.
- Hanya pemilik yang bisa membatalkan pengajuan, sebelum acaranya mulai, dan alasan pembatalan wajib diisi.
- Surat permohonan bersifat privat: hanya pemilik, admin, dan pimpinan yang bisa membuka.
- Akun baru harus memakai email kampus dan selalu berperan peminjam.

Pindai QR di terminal dengan aplikasi **Expo Go** (Android/iOS), atau tekan `a` untuk emulator Android, `i` untuk iOS Simulator, dan `w` untuk browser.

### Membuat APK (Android)

```bash
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

Setelah build selesai, EAS memberi link untuk mengunduh `.apk` yang bisa langsung dipasang di HP.

## Akun contoh

Password semua akun: `siruang2026`. Sesuai DPPL (PM-01), kolom email terisi email terakhir yang login di perangkat ini, dan **Akses cepat** menampilkan akun yang pernah login di perangkat ini, ditambah akun admin contoh. Memilih akun admin contoh langsung masuk; akun lain cukup mengisi email, lalu password diketik.

| Peran | Akun | Email |
| --- | --- | --- |
| Peminjam (mahasiswa) | Nazla Zaskya Mouzha Harahap | nazla.harahap@student.telkomuniversity.ac.id |
| Peminjam (mahasiswa) | Adnafika Hanina Ridwan | adnafika.ridwan@student.telkomuniversity.ac.id |
| Peminjam (organisasi) | HIMA IF, HIMA DS, BEM KEMA | hima.if@…, hima.ds@…, bem.kema@student.telkomuniversity.ac.id |
| Admin Gedung/Fakultas | Gedung Kuliah Umum (KU1, KU2, KU3) | ku@admingedung.telkomuniversity.ac.id |
| Admin Gedung/Fakultas | TULT | tult@admingedung.telkomuniversity.ac.id |
| Admin Gedung/Fakultas | FIF, FTE, FRI, FEB, FKB, FIK, FIT | fif@admingedung…, fte@admingedung…, dst. |
| Admin Gedung/Fakultas | Pascasarjana, Kemahasiswaan | pasca@admingedung…, kemahasiswaan@admingedung… |
| Admin Pusat/Pimpinan | Admin Pusat | pimpinan@adminpusat.telkomuniversity.ac.id |

Data contoh berisi 29 ruangan di 24 gedung (mis. KU3.04.13, KU1.02.08, TULT 0604, D201, Convention Hall). Aula besar (Convention Hall, Gedung Damar, Gedung Pelampong, Ruang Rapat Bangkit) selalu diproses Admin Pusat. Pengajuan yang belum diproses 2 hari ditandai **Lewat batas**.

Peran ditentukan dari domain email:

| Domain email | Peran |
| --- | --- |
| `@student.telkomuniversity.ac.id` | Peminjam (mahasiswa, organisasi) |
| `@telkomuniversity.ac.id` | Peminjam (dosen, pegawai, unit kerja) |
| `@admingedung.telkomuniversity.ac.id` | Admin Gedung/Fakultas |
| `@adminpusat.telkomuniversity.ac.id` | Admin Pusat/Pimpinan |

Akun peminjam baru bisa dibuat lewat **Daftar** di layar Masuk. Email domain admin tidak bisa didaftarkan sendiri; akun admin dibuat lewat `npm run seed` atau Dashboard Supabase.

## Fitur ↔ use case SKPL

| Use case | Layar | File |
| --- | --- | --- |
| UC-01 Login | Masuk, Akses cepat, menu sesuai role (Lupa password dan Daftar Akun di luar UC-01) | `app/login.tsx`, `app/daftar.tsx`, `app/lupa.tsx`, `app/index.tsx` |
| UC-02 Cek ketersediaan | Jadwal per ruangan: filter gedung/kapasitas, kalender, pilih slot lalu Ajukan | `app/(peminjam)/jadwal.tsx` |
| UC-03 Detail & galeri ruangan | Foto, kapasitas, fasilitas, jam kosong hari ini | `app/ruangan/[id].tsx` |
| UC-04 Ajukan peminjaman | Formulir 3 bagian, keterangan, unggah surat PDF (maks. 2 MB) | `app/ajukan.tsx`, `app/berhasil/[id].tsx` |
| UC-05 Rekomendasi ruangan | Muncul di formulir saat ruangan bentrok: maks. 3 ruangan lain yang kosong, kapasitas cukup, tingkat sama | `app/ajukan.tsx` |
| UC-06 Status & riwayat | Daftar pengajuan dan linimasa status | `app/(peminjam)/pengajuan.tsx`, `app/detail/[id].tsx` |
| UC-07 Batalkan peminjaman | Konfirmasi batal dengan alasan wajib, slot kembali tersedia | `app/detail/[id].tsx` |
| UC-08 Persetujuan Admin Gedung | Beranda, daftar Persetujuan, periksa + catatan, tolak dengan alasan | `app/admin/index.tsx`, `app/admin/antrean.tsx`, `app/periksa/[id].tsx` |
| UC-09 Persetujuan Pimpinan | Pengajuan tingkat universitas | `app/pimpinan/index.tsx`, `app/periksa/[id].tsx` |
| UC-10 Kirim notifikasi status | Notifikasi keputusan di aplikasi, salinan ke email/WhatsApp | `app/notifikasi.tsx`, `supabase/functions/notify` |
| UC-11 Kelola data ruangan | Tambah, ubah, hapus (beserta foto), status Aktif/Tidak Aktif | `app/admin/ruangan.tsx`, `app/ruang-form.tsx` |
| UC-12 Rekap penggunaan | Angka per bulan dan per gedung, unduh PDF dan Excel (.xlsx) | `app/pimpinan/rekap.tsx` |
| UC-13 Info pemakai slot | Lembar info saat slot terpakai diketuk | `app/(peminjam)/jadwal.tsx` |
| UC-14 Terima pengingat pengajuan | Pengajuan yang belum diproses 2 hari ditandai Lewat batas dan muncul sebagai pengingat (aplikasi + email), dijalankan pg_cron tiap jam | `app/admin/index.tsx`, `app/notifikasi.tsx` |

Notifikasi dalam aplikasi dikirim setiap kali ada pengajuan baru, persetujuan, penolakan, atau pembatalan (`app/notifikasi.tsx`). Profil tiap peran ada di `components/account.tsx` (termasuk nomor WhatsApp peminjam).

## Struktur

```
src/
  app/          layar (Expo Router)
  components/   komponen UI bersama
  data/         tipe, data awal, logika bisnis, store (online/offline), remote (Supabase)
  lib/          waktu & tanggal, file/PDF
  theme.ts      warna, font, jarak
supabase/
  schema.sql    skema database, RLS, fungsi server
  functions/notify/  pengirim email & WhatsApp
scripts/
  seed-supabase.ts  pengisi data awal ke Supabase
```

Semua aturan bisnis di aplikasi ada di `src/data/logic.ts`: cek bentrok, linimasa slot, rekomendasi, pengingat, dan rekap. Perubahan data dilakukan lewat `src/data/store.tsx`.

## Catatan penting

- Semua yang bergantung pada waktu (jam, slot yang sudah lewat, "kosong sekarang", "x menit lalu", tanda lewat batas, sapaan) diperbarui otomatis setiap menit dan saat aplikasi dibuka lagi. Data antarperangkat tersinkron realtime saat online.
- Notifikasi muncul di dalam aplikasi (realtime saat online). Email dan WhatsApp aktif setelah fungsi `notify` dipasang (lihat di atas). Push notification ke HP yang tertutup belum dibuat.
- Di layar tab, tarik layar ke bawah untuk menyegarkan data saat online.
- Nama gedung memakai gedung asli Tel-U. Nama orang, nomor ruangan tertentu, dan angka riwayat adalah data contoh.
- **Akun → Kembalikan data contoh** (hanya di mode offline) mengembalikan semua data ke kondisi awal.
