-- bersihkan versi lama
drop trigger if exists on_auth_user_created on auth.users;
drop table if exists public.notifications, public.bookings, public.classes, public.rooms, public.profiles, public.buildings cascade;
drop function if exists public.handle_new_user, public.my_profile, public.submit_booking, public.cancel_booking,
  public.decide_booking, public.delete_room, public.set_phone, public.set_notify_prefs, public.mark_notifications_read,
  public.slot_conflict, public.reviewer_ids, public.manages_building, public.fmt_range cascade;
drop sequence if exists public.booking_seq;

do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'Pengguna' and column_name = 'authId') then
    drop table if exists public."LogSistem", public."RekapPenggunaan", public."Notifikasi", public."Persetujuan", public."SuratPermohonan",
      public."Peminjaman", public."SlotJadwal", public."FotoRuangan", public."Fasilitas", public."Ruangan", public."AdminPusatPimpinan",
      public."AdminGedungFakultas", public."Gedung", public."Admin", public."DosenPegawai", public."Mahasiswa", public."Peminjam",
      public."Pengguna" cascade;
  end if;
end $$;
drop function if exists public."roleSaya"() cascade;
drop function if exists public."cekBisaDibatalkan"(varchar) cascade;
drop function if exists public."buatPengingat"() cascade;
drop function if exists public."simpanRekap"(text, varchar, jsonb) cascade;
drop function if exists public."simpanPengajuan"(varchar, text, varchar, date, int, int, int, text, int, text);
drop function if exists public."simpanDataRuangan"(varchar, text, varchar, text, int, int, varchar, text[], text[]);

create extension if not exists pgcrypto with schema extensions;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'tinyint' and typnamespace = 'public'::regnamespace) then
    create domain public.tinyint as smallint check (value between 0 and 255);
  end if;
  if not exists (select 1 from pg_type where typname = 'datetime' and typnamespace = 'public'::regnamespace) then
    create domain public.datetime as timestamp(0);
  end if;
end $$;

create or replace function public.waktu_jakarta()
returns timestamp language sql stable
as $$ select (now() at time zone 'Asia/Jakarta')::timestamp(0) $$;

-- tabel (sesuai laporan perancangan basis data)
create table if not exists public."Pengguna" (
  "idPengguna" int generated always as identity primary key,
  nama         varchar(100) not null,
  email        varchar(100) not null unique,
  password     varchar(255) not null,
  role         varchar(20)  not null check (role in ('Peminjam', 'AdminGedungFakultas', 'AdminPusatPimpinan')),
  "statusAkun" varchar(10)  not null default 'Aktif' check ("statusAkun" in ('Aktif', 'Nonaktif'))
);

create table if not exists public."Peminjam" (
  "idPengguna"      int primary key references public."Pengguna" on delete cascade,
  "nomorInduk"      varchar(20) not null unique,
  "noTelepon"       varchar(15) not null default '',
  "kanalNotifikasi" varchar(10) not null default 'Email' check ("kanalNotifikasi" in ('Email', 'WhatsApp'))
);

create table if not exists public."Mahasiswa" (
  "idPengguna"   int primary key references public."Peminjam" on delete cascade,
  "programStudi" varchar(50) not null,
  organisasi     varchar(100)
);

create table if not exists public."DosenPegawai" (
  "idPengguna" int primary key references public."Peminjam" on delete cascade,
  "unitKerja"  varchar(100) not null,
  jabatan      varchar(50)
);

create table if not exists public."Admin" (
  "idPengguna"      int primary key references public."Pengguna" on delete cascade,
  "wilayahWewenang" varchar(12) not null check ("wilayahWewenang" in ('Fakultas', 'Universitas'))
);

create table if not exists public."Gedung" (
  "idGedung"   varchar(10)  primary key,
  "namaGedung" varchar(100) not null,
  fakultas     varchar(100) not null
);

create table if not exists public."AdminGedungFakultas" (
  "idPengguna" int primary key references public."Admin" on delete cascade,
  "idGedung"   varchar(10) not null references public."Gedung"
);

create table if not exists public."AdminPusatPimpinan" (
  "idPengguna"      int primary key references public."Admin" on delete cascade,
  "jabatanPimpinan" varchar(50) not null
);

create table if not exists public."Ruangan" (
  "idRuangan"     varchar(15)  primary key,
  "idGedung"      varchar(10)  not null references public."Gedung",
  "namaRuangan"   varchar(100) not null,
  lantai          tinyint      not null,
  kapasitas       smallint     not null check (kapasitas > 0),
  "statusRuangan" varchar(12)  not null default 'Aktif' check ("statusRuangan" in ('Aktif', 'Tidak Aktif'))
);
create unique index if not exists "Ruangan_namaRuangan_unik" on public."Ruangan" (lower("namaRuangan"));

create table if not exists public."Fasilitas" (
  "idFasilitas"   int generated always as identity primary key,
  "idRuangan"     varchar(15) references public."Ruangan" on delete set null,
  "namaFasilitas" varchar(50) not null,
  kondisi         varchar(15) not null default 'Baik' check (kondisi in ('Baik', 'Rusak Ringan', 'Rusak Berat'))
);

create table if not exists public."FotoRuangan" (
  "idFoto"    int generated always as identity primary key,
  "idRuangan" varchar(15)  not null references public."Ruangan" on delete cascade,
  "fileFoto"  varchar(255) not null,
  keterangan  varchar(100)
);

create table if not exists public."SlotJadwal" (
  "idSlot"     int generated always as identity primary key,
  "idRuangan"  varchar(15) not null references public."Ruangan" on delete cascade,
  tanggal      date not null,
  "jamMulai"   time not null check ("jamMulai" >= '07:00'),
  "jamSelesai" time not null check ("jamSelesai" <= '21:00'),
  "statusSlot" varchar(10) not null default 'Tersedia' check ("statusSlot" in ('Tersedia', 'Diajukan', 'Terpakai')),
  unique ("idRuangan", tanggal, "jamMulai"),
  check ("jamSelesai" > "jamMulai")
);

create table if not exists public."Peminjaman" (
  "nomorPengajuan"        varchar(20)  primary key,
  "idPengguna"            int          not null references public."Peminjam",
  "idSlot"                int          not null references public."SlotJadwal" on delete restrict,
  "namaKegiatan"          varchar(100) not null,
  "tingkatKegiatan"       varchar(12)  not null check ("tingkatKegiatan" in ('Fakultas', 'Universitas')),
  "jumlahPeserta"         smallint     not null check ("jumlahPeserta" > 0),
  status                  varchar(20)  not null default 'Menunggu Persetujuan'
                          check (status in ('Menunggu Persetujuan', 'Disetujui', 'Ditolak', 'Dibatalkan')),
  "tanggalPengajuan"      datetime     not null default public.waktu_jakarta(),
  "batasPembatalan"       datetime     not null,
  "batasWaktuPersetujuan" datetime     not null,
  "alasanPembatalan"      varchar(255),
  check (status <> 'Dibatalkan' or "alasanPembatalan" is not null)
);
create index if not exists "Peminjaman_idSlot" on public."Peminjaman" ("idSlot");
create index if not exists "Peminjaman_idPengguna" on public."Peminjaman" ("idPengguna");
create index if not exists "SlotJadwal_ruang_tanggal" on public."SlotJadwal" ("idRuangan", tanggal);

create table if not exists public."SuratPermohonan" (
  "idSurat"        int generated always as identity primary key,
  "nomorPengajuan" varchar(20)  not null unique references public."Peminjaman" on delete cascade,
  "namaFile"       varchar(255) not null,
  "formatFile"     varchar(5)   not null default 'PDF' check ("formatFile" = 'PDF'),
  "ukuranFile"     int          not null check ("ukuranFile" between 1 and 2097152),
  "tanggalUnggah"  datetime     not null default public.waktu_jakarta()
);

create table if not exists public."Persetujuan" (
  "idPersetujuan"    int generated always as identity primary key,
  "nomorPengajuan"   varchar(20) not null unique references public."Peminjaman" on delete cascade,
  "idPengguna"       int         not null references public."Admin",
  keputusan          varchar(10) not null check (keputusan in ('Disetujui', 'Ditolak')),
  catatan            varchar(255),
  "alasanPenolakan"  varchar(255),
  "tanggalKeputusan" datetime    not null default public.waktu_jakarta(),
  check (keputusan <> 'Ditolak' or "alasanPenolakan" is not null)
);

create table if not exists public."Notifikasi" (
  "idNotifikasi"    int generated always as identity primary key,
  "idPengguna"      int          not null references public."Pengguna" on delete cascade,
  "nomorPengajuan"  varchar(20)  not null references public."Peminjaman" on delete cascade,
  jenis             varchar(10)  not null check (jenis in ('Keputusan', 'Pengingat')),
  pesan             varchar(255) not null,
  kanal             varchar(10)  not null default 'Aplikasi' check (kanal in ('Aplikasi', 'Email', 'WhatsApp')),
  "waktuKirim"      datetime,
  "statusKirim"     varchar(10)  not null default 'Menunggu' check ("statusKirim" in ('Menunggu', 'Terkirim', 'Gagal')),
  "jumlahPercobaan" tinyint      not null default 0 check ("jumlahPercobaan" <= 3),
  "statusBaca"      boolean      not null default false
);
create index if not exists "Notifikasi_penerima" on public."Notifikasi" ("idPengguna", "idNotifikasi" desc);

create table if not exists public."RekapPenggunaan" (
  "idRekap"          int generated always as identity primary key,
  "idPengguna"       int          not null references public."AdminPusatPimpinan",
  "idGedung"         varchar(10)  not null references public."Gedung",
  periode            varchar(20)  not null,
  "totalPeminjaman"  int          not null,
  "tingkatPemakaian" decimal(5,2) not null,
  "formatUnduh"      varchar(5)   check ("formatUnduh" in ('PDF', 'Excel'))
);

create table if not exists public."LogSistem" (
  "idLog"        int generated always as identity primary key,
  "idNotifikasi" int          not null references public."Notifikasi" on delete cascade,
  "waktuCatat"   datetime     not null default public.waktu_jakarta(),
  keterangan     varchar(255) not null
);

create sequence if not exists public."nomorPengajuan_urut" start 1000;

-- fungsi bantu
create or replace function public."idSaya"()
returns int language sql stable security definer set search_path = public, pg_temp
as $$ select "idPengguna" from public."Pengguna" where email = lower(auth.jwt() ->> 'email') and "statusAkun" = 'Aktif' $$;

create or replace function public."bacaRole"()
returns varchar language sql stable security definer set search_path = public, pg_temp
as $$ select role from public."Pengguna" where "idPengguna" = public."idSaya"() $$;

create or replace function public.rentang_jam(a time, b time)
returns text language sql immutable
as $$ select to_char(a, 'HH24.MI') || '–' || to_char(b, 'HH24.MI') $$;

create or replace function public.gedung_kelolaan(p_admin int)
returns setof varchar language sql stable security definer set search_path = public, pg_temp
as $$
  select g2."idGedung"
  from public."AdminGedungFakultas" a
  join public."Gedung" g1 on g1."idGedung" = a."idGedung"
  join public."Gedung" g2 on g2.fakultas = g1.fakultas
  where a."idPengguna" = p_admin
$$;

create or replace function public.ruangan_universitas(p_ruangan varchar)
returns boolean language sql stable security definer set search_path = public, pg_temp
as $$
  select coalesce((select g.fakultas = 'Universitas' from public."Ruangan" r join public."Gedung" g using ("idGedung")
                   where r."idRuangan" = p_ruangan), false)
$$;

create or replace function public.peninjau(p_tingkat varchar, p_ruangan varchar)
returns setof int language sql stable security definer set search_path = public, pg_temp
as $$
  select ap."idPengguna" from public."AdminPusatPimpinan" ap
  where p_tingkat = 'Universitas' or public.ruangan_universitas(p_ruangan)
  union
  select ag."idPengguna" from public."AdminGedungFakultas" ag
  where p_tingkat = 'Fakultas' and not public.ruangan_universitas(p_ruangan)
    and (select r."idGedung" from public."Ruangan" r where r."idRuangan" = p_ruangan) in (select public.gedung_kelolaan(ag."idPengguna"))
$$;

create or replace function public.bentrok(p_ruangan varchar, p_tanggal date, p_mulai time, p_selesai time, p_abaikan varchar default null)
returns text language sql stable security definer set search_path = public, pg_temp
as $$
  select p."namaKegiatan"
  from public."Peminjaman" p join public."SlotJadwal" s using ("idSlot")
  where s."idRuangan" = p_ruangan and s.tanggal = p_tanggal
    and p.status in ('Menunggu Persetujuan', 'Disetujui')
    and s."jamMulai" < p_selesai and p_mulai < s."jamSelesai"
    and (p_abaikan is null or p."nomorPengajuan" <> p_abaikan)
  limit 1
$$;

create or replace function public.kirim_notifikasi(p_pengguna int, p_nomor varchar, p_jenis varchar, p_judul text, p_isi text)
returns void language sql security definer set search_path = public, pg_temp
as $$
  insert into public."Notifikasi" ("idPengguna", "nomorPengajuan", jenis, pesan, kanal, "waktuKirim", "statusKirim")
  values (p_pengguna, p_nomor, p_jenis, left(p_judul || E'\n' || p_isi, 255), 'Aplikasi', public.waktu_jakarta(), 'Terkirim')
$$;

-- UC-01 login
create or replace function public."verifikasiAkun"(p_email text, p_password text)
returns varchar language plpgsql security definer set search_path = public, extensions, pg_temp
as $$
declare
  u public."Pengguna";
begin
  select * into u from public."Pengguna" where email = lower(trim(p_email));
  if u."idPengguna" is null or u.password <> extensions.crypt(p_password, u.password) then
    perform pg_sleep(0.5);
    raise exception 'Email atau password salah';
  end if;
  if u."statusAkun" <> 'Aktif' then raise exception 'Akun tidak aktif. Hubungi Admin Pusat.'; end if;
  return u.role;
end;
$$;

-- daftar akun peminjam
create or replace function public."validasiDataPendaftaran"(p_email text, p_nomor_induk text)
returns boolean language plpgsql stable security definer set search_path = public, pg_temp
as $$
begin
  if public.peran_dari_email(p_email) is distinct from 'Peminjam' then
    if public.peran_dari_email(p_email) is not null then
      raise exception 'Akun admin tidak bisa didaftarkan sendiri. Hubungi Admin Pusat.';
    end if;
    raise exception 'Gunakan email kampus @telkomuniversity.ac.id atau @student.telkomuniversity.ac.id.';
  end if;
  if exists (select 1 from public."Pengguna" where email = lower(trim(p_email))) then
    raise exception 'Email ini sudah terdaftar. Silakan masuk.';
  end if;
  if exists (select 1 from public."Peminjam" where "nomorInduk" = trim(p_nomor_induk)) then
    raise exception 'NIM/NIP ini sudah terdaftar.';
  end if;
  return true;
end;
$$;

-- peran ditentukan dari domain email
create or replace function public.peran_dari_email(p_email text)
returns varchar language sql immutable set search_path = public, pg_temp
as $$
  select case
    when lower(trim(p_email)) ~ '^[^@\s]+@adminpusat\.telkomuniversity\.ac\.id$' then 'AdminPusatPimpinan'
    when lower(trim(p_email)) ~ '^[^@\s]+@admingedung\.telkomuniversity\.ac\.id$' then 'AdminGedungFakultas'
    when lower(trim(p_email)) ~ '^[^@\s]+@(student\.)?telkomuniversity\.ac\.id$' then 'Peminjam'
  end
$$;

create or replace function public."buatAkunPeminjam"()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}');
  peran text := public.peran_dari_email(new.email);
  jenis text;
  id_baru int;
  nama_baru text := coalesce(nullif(trim(meta ->> 'name'), ''), split_part(new.email, '@', 1));
begin
  if peran is null then
    raise exception 'Gunakan email kampus @telkomuniversity.ac.id atau @student.telkomuniversity.ac.id.';
  end if;

  -- akun admin hanya aktif kalau dibuat dari server (app_metadata.peran cocok dengan domain)
  if peran <> 'Peminjam' then
    if coalesce(new.raw_app_meta_data ->> 'peran', '') <> peran
       or exists (select 1 from public."Pengguna" where email = lower(new.email)) then
      return new;
    end if;
    if peran = 'AdminGedungFakultas' and not exists (select 1 from public."Gedung" where "idGedung" = new.raw_app_meta_data ->> 'gedung') then
      raise exception 'Gedung untuk admin ini tidak ditemukan.';
    end if;
  elsif tg_op = 'UPDATE' then
    return new;
  end if;

  insert into public."Pengguna" (nama, email, password, role)
  values (nama_baru, lower(new.email), new.encrypted_password, peran)
  returning "idPengguna" into id_baru;

  if peran = 'Peminjam' then
    jenis := coalesce(nullif(meta ->> 'kind', ''), case when lower(new.email) like '%@student.%' then 'mhs' else 'dosen' end);
    if coalesce(trim(meta ->> 'id_number'), '') = '' then raise exception 'NIM/NIP wajib diisi.'; end if;
    insert into public."Peminjam" ("idPengguna", "nomorInduk") values (id_baru, trim(meta ->> 'id_number'));
    if jenis in ('mhs', 'org') then
      insert into public."Mahasiswa" ("idPengguna", "programStudi", organisasi)
      values (id_baru, left(coalesce(nullif(trim(meta ->> 'unit'), ''), 'Mahasiswa'), 50),
              case when jenis = 'org' then nama_baru else nullif(trim(meta ->> 'org'), '') end);
    else
      insert into public."DosenPegawai" ("idPengguna", "unitKerja", jabatan)
      values (id_baru, coalesce(nullif(trim(meta ->> 'unit'), ''), 'Dosen/Staf'), case when jenis = 'unit' then 'Unit kerja' end);
    end if;
  else
    insert into public."Admin" ("idPengguna", "wilayahWewenang")
    values (id_baru, case when peran = 'AdminPusatPimpinan' then 'Universitas' else 'Fakultas' end);
    if peran = 'AdminGedungFakultas' then
      insert into public."AdminGedungFakultas" ("idPengguna", "idGedung") values (id_baru, new.raw_app_meta_data ->> 'gedung');
    else
      insert into public."AdminPusatPimpinan" ("idPengguna", "jabatanPimpinan")
      values (id_baru, coalesce(new.raw_app_meta_data ->> 'jabatan', 'Admin Pusat'));
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.simpan_password()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  update public."Pengguna" set password = new.encrypted_password where email = lower(new.email);
  return new;
end;
$$;

drop trigger if exists "buatPengguna" on auth.users;
drop function if exists public."buatPengguna"();
drop trigger if exists "buatAkunPeminjam" on auth.users;
create trigger "buatAkunPeminjam" after insert or update of raw_app_meta_data on auth.users
  for each row execute procedure public."buatAkunPeminjam"();
drop trigger if exists simpan_password on auth.users;
create trigger simpan_password after update of encrypted_password on auth.users
  for each row when (new.encrypted_password is distinct from old.encrypted_password)
  execute procedure public.simpan_password();

-- UC-04 simpan pengajuan
create or replace function public."simpanPengajuan"(
  p_ruangan varchar, p_kegiatan text, p_tingkat varchar, p_tanggal date,
  p_mulai int, p_selesai int, p_peserta int,
  p_file text, p_ukuran int
) returns varchar
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  saya int := public."idSaya"();
  nama_saya text;
  r public."Ruangan";
  sekarang timestamp := public.waktu_jakarta();
  jam_a time := make_time(p_mulai / 60, p_mulai % 60, 0);
  jam_b time := make_time(p_selesai / 60, p_selesai % 60, 0);
  slot int;
  nomor varchar;
  pid int;
begin
  if saya is null or public."bacaRole"() <> 'Peminjam' then raise exception 'Hanya peminjam yang bisa mengajukan.'; end if;
  select nama into nama_saya from public."Pengguna" where "idPengguna" = saya;
  select * into r from public."Ruangan" where "idRuangan" = p_ruangan;
  if r."idRuangan" is null or r."statusRuangan" <> 'Aktif' then raise exception 'Ruangan sedang tidak bisa dipinjam.'; end if;
  if coalesce(trim(p_kegiatan), '') = '' then raise exception 'Nama kegiatan wajib diisi.'; end if;
  if p_tingkat not in ('Fakultas', 'Universitas') then raise exception 'Tingkat kegiatan tidak valid.'; end if;
  if public.ruangan_universitas(p_ruangan) then p_tingkat := 'Universitas'; end if;
  if p_mulai < 420 or p_selesai > 1260 or p_selesai <= p_mulai then raise exception 'Jam di luar operasional 07.00–21.00.'; end if;
  if p_tanggal + jam_a <= sekarang then raise exception 'Waktu yang dipilih sudah lewat.'; end if;
  if p_peserta < 1 then raise exception 'Isi jumlah peserta.'; end if;
  if p_peserta > r.kapasitas then raise exception 'Peserta melebihi kapasitas % orang.', r.kapasitas; end if;
  if coalesce(p_file, '') = '' then raise exception 'Surat permohonan wajib diunggah.'; end if;
  if p_ukuran > 2097152 then raise exception 'Ukuran surat maksimal 2 MB.'; end if;

  perform pg_advisory_xact_lock(hashtext(p_ruangan || p_tanggal::text));
  if public.bentrok(p_ruangan, p_tanggal, jam_a, jam_b) is not null then raise exception 'CONFLICT'; end if;

  select "idSlot" into slot from public."SlotJadwal"
   where "idRuangan" = p_ruangan and tanggal = p_tanggal and "jamMulai" = jam_a for update;
  if slot is null then
    insert into public."SlotJadwal" ("idRuangan", tanggal, "jamMulai", "jamSelesai", "statusSlot")
    values (p_ruangan, p_tanggal, jam_a, jam_b, 'Diajukan') returning "idSlot" into slot;
  else
    update public."SlotJadwal" set "jamSelesai" = jam_b, "statusSlot" = 'Diajukan' where "idSlot" = slot;
  end if;

  nomor := 'SR-' || to_char(sekarang, 'YYMMDD') || '-' || lpad(nextval('public."nomorPengajuan_urut"')::text, 4, '0');
  insert into public."Peminjaman" ("nomorPengajuan", "idPengguna", "idSlot", "namaKegiatan", "tingkatKegiatan", "jumlahPeserta",
                                   "batasPembatalan", "batasWaktuPersetujuan")
  values (nomor, saya, slot, left(trim(p_kegiatan), 100), p_tingkat, p_peserta,
          p_tanggal + jam_a, public.waktu_jakarta() + interval '2 days');
  insert into public."SuratPermohonan" ("nomorPengajuan", "namaFile", "ukuranFile") values (nomor, p_file, greatest(p_ukuran, 1));

  perform public.kirim_notifikasi(saya, nomor, 'Keputusan', 'Pengajuan terkirim', trim(p_kegiatan) || ' · ' || r."namaRuangan");
  for pid in select public.peninjau(p_tingkat, p_ruangan) loop
    perform public.kirim_notifikasi(pid, nomor, 'Pengingat', 'Pengajuan baru',
      trim(p_kegiatan) || ' · ' || r."namaRuangan" || ', ' || to_char(p_tanggal, 'DD/MM') || ' ' || public.rentang_jam(jam_a, jam_b) || '.');
  end loop;
  return nomor;
end;
$$;

-- UC-07 batalkan peminjaman
create or replace function public."periksaBatasPembatalan"(p_nomor varchar)
returns boolean language sql stable security definer set search_path = public, pg_temp
as $$
  select exists (select 1 from public."Peminjaman"
                 where "nomorPengajuan" = p_nomor and "idPengguna" = public."idSaya"()
                   and status in ('Menunggu Persetujuan', 'Disetujui') and public.waktu_jakarta() < "batasPembatalan")
$$;

create or replace function public."batalkanPeminjaman"(p_nomor varchar, p_alasan text)
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  p public."Peminjaman";
  s public."SlotJadwal";
  nama_saya text;
  pid int;
begin
  if coalesce(trim(p_alasan), '') = '' then raise exception 'Alasan pembatalan wajib diisi.'; end if;
  select * into p from public."Peminjaman" where "nomorPengajuan" = p_nomor for update;
  if p."nomorPengajuan" is null or p."idPengguna" <> public."idSaya"() then raise exception 'Pengajuan tidak ditemukan.'; end if;
  if not public."periksaBatasPembatalan"(p_nomor) then
    raise exception 'Peminjaman tidak dapat dibatalkan karena sudah melewati batas waktu pembatalan.';
  end if;
  update public."Peminjaman" set status = 'Dibatalkan', "alasanPembatalan" = left(trim(p_alasan), 255) where "nomorPengajuan" = p_nomor;
  update public."SlotJadwal" set "statusSlot" = 'Tersedia' where "idSlot" = p."idSlot" returning * into s;
  select nama into nama_saya from public."Pengguna" where "idPengguna" = p."idPengguna";

  perform public.kirim_notifikasi(p."idPengguna", p_nomor, 'Keputusan', 'Peminjaman dibatalkan',
    p."namaKegiatan" || ' · ' || (select "namaRuangan" from public."Ruangan" where "idRuangan" = s."idRuangan") || '. Alasan: ' || trim(p_alasan));
  for pid in select public.peninjau(p."tingkatKegiatan", s."idRuangan") loop
    perform public.kirim_notifikasi(pid, p_nomor, 'Pengingat', 'Peminjaman dibatalkan',
      nama_saya || ' membatalkan ' || p."namaKegiatan" || '. Alasan: ' || trim(p_alasan) || ' Slotnya kembali tersedia.');
  end loop;
end;
$$;

-- UC-08 / UC-09 keputusan admin
create or replace function public."simpanKeputusan"(p_nomor varchar, p_keputusan varchar, p_alasan text default null, p_catatan text default null)
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  saya int := public."idSaya"();
  p public."Peminjaman";
  s public."SlotJadwal";
  nama_ruang text;
  lain text;
begin
  select * into p from public."Peminjaman" where "nomorPengajuan" = p_nomor for update;
  if p."nomorPengajuan" is null then raise exception 'Pengajuan tidak ditemukan.'; end if;
  select * into s from public."SlotJadwal" where "idSlot" = p."idSlot";
  if saya is null or saya not in (select public.peninjau(p."tingkatKegiatan", s."idRuangan")) then
    raise exception 'Kamu tidak berwenang memproses pengajuan ini.';
  end if;
  if p.status <> 'Menunggu Persetujuan' then raise exception 'Pengajuan ini sudah diproses.'; end if;
  if p_keputusan not in ('Disetujui', 'Ditolak') then raise exception 'Keputusan tidak valid.'; end if;
  if p_keputusan = 'Ditolak' and coalesce(trim(p_alasan), '') = '' then raise exception 'Alasan penolakan wajib diisi.'; end if;
  if p_keputusan = 'Disetujui' then
    lain := public.bentrok(s."idRuangan", s.tanggal, s."jamMulai", s."jamSelesai", p_nomor);
    if lain is not null then raise exception 'Bentrok dengan %.', lain; end if;
  end if;

  insert into public."Persetujuan" ("nomorPengajuan", "idPengguna", keputusan, catatan, "alasanPenolakan")
  values (p_nomor, saya, p_keputusan,
          case when p_keputusan = 'Disetujui' then left(nullif(trim(p_catatan), ''), 255) end,
          case when p_keputusan = 'Ditolak' then left(trim(p_alasan), 255) end);
  update public."Peminjaman" set status = p_keputusan where "nomorPengajuan" = p_nomor;
  update public."SlotJadwal" set "statusSlot" = case when p_keputusan = 'Disetujui' then 'Terpakai' else 'Tersedia' end
   where "idSlot" = p."idSlot";

  select "namaRuangan" into nama_ruang from public."Ruangan" where "idRuangan" = s."idRuangan";
  perform public.kirim_notifikasi(p."idPengguna", p_nomor, 'Keputusan',
    case when p_keputusan = 'Disetujui' then 'Pengajuan disetujui' else 'Pengajuan ditolak' end,
    case when p_keputusan = 'Disetujui'
      then p."namaKegiatan" || ' · ' || nama_ruang || ', ' || to_char(s.tanggal, 'DD/MM') || ' ' || public.rentang_jam(s."jamMulai", s."jamSelesai")
           || coalesce('. ' || nullif(trim(p_catatan), ''), '')
      else p."namaKegiatan" || '. ' || trim(p_alasan)
    end);
end;
$$;

-- UC-14 pengingat pengajuan lewat batas
create or replace function public."periksaBatasWaktu"()
returns int language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  baru int := 0;
  x record;
begin
  if public."idSaya"() is not null and coalesce(public."bacaRole"(), '') not in ('AdminGedungFakultas', 'AdminPusatPimpinan') then
    return 0;
  end if;
  for x in
    select p."nomorPengajuan", p."namaKegiatan", p."tanggalPengajuan", r."namaRuangan", pid
    from public."Peminjaman" p
    join public."SlotJadwal" s using ("idSlot")
    join public."Ruangan" r using ("idRuangan")
    cross join lateral public.peninjau(p."tingkatKegiatan", s."idRuangan") pid
    where p.status = 'Menunggu Persetujuan' and p."batasWaktuPersetujuan" < public.waktu_jakarta() and s.tanggal >= public.waktu_jakarta()::date
  loop
    if not exists (select 1 from public."Notifikasi" n where n."idPengguna" = x.pid and n."nomorPengajuan" = x."nomorPengajuan"
                   and n.jenis = 'Pengingat' and n.pesan like 'Pengingat:%') then
      perform public.kirim_notifikasi(x.pid, x."nomorPengajuan", 'Pengingat', 'Pengingat: belum diproses',
        x."namaKegiatan" || ' (' || x."namaRuangan" || ') menunggu sejak ' || to_char(x."tanggalPengajuan", 'DD/MM') || '.');
      baru := baru + 1;
    end if;
  end loop;
  return baru;
end;
$$;

-- UC-11 kelola data ruangan
create or replace function public."simpanDataRuangan"(
  p_id varchar, p_nama text, p_gedung varchar, p_lantai int, p_kapasitas int,
  p_status varchar, p_fasilitas text[], p_foto text[]
) returns varchar
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  saya int := public."idSaya"();
  kelola varchar[];
  id_ruang varchar := p_id;
  lama public."Ruangan";
  f text;
begin
  select array_agg(g) into kelola from public.gedung_kelolaan(saya) g;
  if saya is null or kelola is null or not (p_gedung = any (kelola)) then raise exception 'Kamu tidak berwenang mengelola ruangan di gedung ini.'; end if;
  if coalesce(trim(p_nama), '') = '' then raise exception 'Kode ruangan wajib diisi.'; end if;
  if p_kapasitas is null or p_kapasitas < 1 then raise exception 'Kapasitas harus lebih dari 0.'; end if;
  if p_status not in ('Aktif', 'Tidak Aktif') then raise exception 'Status ruangan tidak valid.'; end if;
  if exists (select 1 from public."Ruangan" where lower("namaRuangan") = lower(trim(p_nama)) and "idRuangan" is distinct from p_id) then
    raise exception 'Kode ruangan sudah dipakai.';
  end if;

  if p_id is not null then
    select * into lama from public."Ruangan" where "idRuangan" = p_id;
    if lama."idRuangan" is null then raise exception 'Ruangan tidak ditemukan.'; end if;
    if not (lama."idGedung" = any (kelola)) then raise exception 'Kamu tidak berwenang mengubah ruangan ini.'; end if;
    update public."Ruangan"
       set "namaRuangan" = trim(p_nama), "idGedung" = p_gedung, lantai = p_lantai, kapasitas = p_kapasitas, "statusRuangan" = p_status
     where "idRuangan" = p_id;
  else
    id_ruang := case when length(trim(p_nama)) <= 15 then trim(p_nama)
                     else left(upper(regexp_replace(p_nama, '[^A-Za-z0-9]', '', 'g')), 11) || '-' || lpad((floor(random() * 1000))::int::text, 3, '0') end;
    if exists (select 1 from public."Ruangan" where "idRuangan" = id_ruang) then
      id_ruang := left(id_ruang, 11) || '-' || lpad((floor(random() * 1000))::int::text, 3, '0');
    end if;
    insert into public."Ruangan" ("idRuangan", "idGedung", "namaRuangan", lantai, kapasitas, "statusRuangan")
    values (id_ruang, p_gedung, trim(p_nama), p_lantai, p_kapasitas, p_status);
  end if;

  delete from public."Fasilitas" where "idRuangan" = id_ruang and not ("namaFasilitas" = any (coalesce(p_fasilitas, '{}')));
  foreach f in array coalesce(p_fasilitas, '{}') loop
    if not exists (select 1 from public."Fasilitas" where "idRuangan" = id_ruang and "namaFasilitas" = f) then
      insert into public."Fasilitas" ("idRuangan", "namaFasilitas") values (id_ruang, left(f, 50));
    end if;
  end loop;

  delete from public."FotoRuangan" where "idRuangan" = id_ruang;
  foreach f in array coalesce(p_foto, '{}') loop
    insert into public."FotoRuangan" ("idRuangan", "fileFoto") values (id_ruang, left(f, 255));
  end loop;
  return id_ruang;
end;
$$;

create or replace function public."hapusRuangan"(p_id varchar)
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  r public."Ruangan";
begin
  select * into r from public."Ruangan" where "idRuangan" = p_id;
  if r."idRuangan" is null or not (r."idGedung" in (select public.gedung_kelolaan(public."idSaya"()))) then
    raise exception 'Kamu tidak berwenang menghapus ruangan ini.';
  end if;
  if exists (select 1 from public."Peminjaman" p join public."SlotJadwal" s using ("idSlot")
             where s."idRuangan" = p_id and p.status in ('Menunggu Persetujuan', 'Disetujui') and s.tanggal >= public.waktu_jakarta()::date) then
    raise exception 'Masih ada pengajuan aktif di ruangan ini. Jadikan Tidak Aktif saja.';
  end if;
  if exists (select 1 from public."Peminjaman" p join public."SlotJadwal" s using ("idSlot") where s."idRuangan" = p_id) then
    raise exception 'Ruangan ini sudah punya riwayat peminjaman, jadi tidak bisa dihapus permanen. Jadikan Tidak Aktif saja.';
  end if;
  delete from public."Ruangan" where "idRuangan" = p_id;
end;
$$;

-- profil dan notifikasi
create or replace function public."simpanNomorTelepon"(p_nomor text)
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if coalesce(p_nomor, '') <> '' and p_nomor !~ '^(\+62|62|0)8[0-9]{7,12}$' then raise exception 'Nomor tidak valid.'; end if;
  update public."Peminjam" set "noTelepon" = coalesce(p_nomor, ''),
         "kanalNotifikasi" = case when coalesce(p_nomor, '') = '' then 'Email' else "kanalNotifikasi" end
   where "idPengguna" = public."idSaya"();
end;
$$;

create or replace function public."simpanKanalNotifikasi"(p_kanal varchar)
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if p_kanal not in ('Email', 'WhatsApp') then raise exception 'Kanal tidak valid.'; end if;
  if p_kanal = 'WhatsApp' and (select "noTelepon" from public."Peminjam" where "idPengguna" = public."idSaya"()) = '' then
    raise exception 'Isi nomor WhatsApp dulu.';
  end if;
  update public."Peminjam" set "kanalNotifikasi" = p_kanal where "idPengguna" = public."idSaya"();
end;
$$;

create or replace function public."tandaiNotifikasiDibaca"()
returns void language sql security definer set search_path = public, pg_temp
as $$ update public."Notifikasi" set "statusBaca" = true where "idPengguna" = public."idSaya"() and not "statusBaca" $$;

-- UC-12 rekap
create or replace function public."unduhRekap"(p_periode text, p_format varchar, p_baris jsonb)
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  saya int := public."idSaya"();
begin
  if not exists (select 1 from public."AdminPusatPimpinan" where "idPengguna" = saya) then raise exception 'Hanya untuk Admin Pusat/Pimpinan.'; end if;
  insert into public."RekapPenggunaan" ("idPengguna", "idGedung", periode, "totalPeminjaman", "tingkatPemakaian", "formatUnduh")
  select saya, b ->> 'idGedung', left(p_periode, 20), (b ->> 'total')::int, (b ->> 'pemakaian')::numeric, p_format
  from jsonb_array_elements(p_baris) b
  where exists (select 1 from public."Gedung" g where g."idGedung" = b ->> 'idGedung');
end;
$$;

create or replace function public.wib(t text)
returns timestamp language sql immutable
as $$ select (t::timestamptz at time zone 'Asia/Jakarta')::timestamp(0) $$;

-- data contoh (npm run seed)
create or replace function public."isiDataContoh"(p jsonb)
returns text language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  x jsonb;
  f text;
  slot int;
  pid int;
  n_baru int := 0;
  jam_a time;
  jam_b time;
begin
  insert into public."Gedung" ("idGedung", "namaGedung", fakultas)
  select g ->> 'id', g ->> 'nama', g ->> 'fakultas' from jsonb_array_elements(p -> 'gedung') g
  on conflict ("idGedung") do update set "namaGedung" = excluded."namaGedung", fakultas = excluded.fakultas;

  for x in select * from jsonb_array_elements(p -> 'ruangan') loop
    insert into public."Ruangan" ("idRuangan", "idGedung", "namaRuangan", lantai, kapasitas, "statusRuangan")
    values (x ->> 'id', x ->> 'gedung', x ->> 'nama', (x ->> 'lantai')::int, (x ->> 'kapasitas')::int, x ->> 'status')
    on conflict ("idRuangan") do update set "idGedung" = excluded."idGedung", "namaRuangan" = excluded."namaRuangan",
      lantai = excluded.lantai, kapasitas = excluded.kapasitas, "statusRuangan" = excluded."statusRuangan";
    delete from public."Fasilitas" where "idRuangan" = x ->> 'id';
    for f in select jsonb_array_elements_text(x -> 'fasilitas') loop
      insert into public."Fasilitas" ("idRuangan", "namaFasilitas") values (x ->> 'id', f);
    end loop;
    delete from public."FotoRuangan" where "idRuangan" = x ->> 'id';
    for f in select jsonb_array_elements_text(x -> 'foto') loop
      insert into public."FotoRuangan" ("idRuangan", "fileFoto") values (x ->> 'id', f);
    end loop;
  end loop;

  for x in select * from jsonb_array_elements(p -> 'peminjaman') loop
    continue when exists (select 1 from public."Peminjaman" where "nomorPengajuan" = x ->> 'nomor');
    select "idPengguna" into pid from public."Pengguna" where email = x ->> 'email';
    jam_a := make_time((x ->> 'mulai')::int / 60, (x ->> 'mulai')::int % 60, 0);
    jam_b := make_time((x ->> 'selesai')::int / 60, (x ->> 'selesai')::int % 60, 0);
    select "idSlot" into slot from public."SlotJadwal"
     where "idRuangan" = x ->> 'ruangan' and tanggal = (x ->> 'tanggal')::date and "jamMulai" = jam_a;
    if slot is null then
      insert into public."SlotJadwal" ("idRuangan", tanggal, "jamMulai", "jamSelesai", "statusSlot")
      values (x ->> 'ruangan', (x ->> 'tanggal')::date, jam_a, jam_b,
              case x ->> 'status' when 'Menunggu Persetujuan' then 'Diajukan' when 'Disetujui' then 'Terpakai' else 'Tersedia' end)
      returning "idSlot" into slot;
    elsif x ->> 'status' in ('Menunggu Persetujuan', 'Disetujui') then
      update public."SlotJadwal" set "jamSelesai" = jam_b,
             "statusSlot" = case x ->> 'status' when 'Disetujui' then 'Terpakai' else 'Diajukan' end
       where "idSlot" = slot;
    end if;
    insert into public."Peminjaman" ("nomorPengajuan", "idPengguna", "idSlot", "namaKegiatan", "tingkatKegiatan", "jumlahPeserta", status,
                                     "tanggalPengajuan", "batasPembatalan", "batasWaktuPersetujuan", "alasanPembatalan")
    values (x ->> 'nomor', pid, slot, x ->> 'kegiatan', x ->> 'tingkat', (x ->> 'peserta')::int, x ->> 'status',
            public.wib(x ->> 'dibuat'), (x ->> 'tanggal')::date + jam_a,
            public.wib(x ->> 'dibuat') + interval '2 days', x ->> 'alasanBatal');
    insert into public."SuratPermohonan" ("nomorPengajuan", "namaFile", "ukuranFile", "tanggalUnggah")
    values (x ->> 'nomor', x ->> 'file', (x ->> 'ukuran')::int, public.wib(x ->> 'dibuat'));
    if x ->> 'status' in ('Disetujui', 'Ditolak') then
      insert into public."Persetujuan" ("nomorPengajuan", "idPengguna", keputusan, catatan, "alasanPenolakan", "tanggalKeputusan")
      values (x ->> 'nomor', (select "idPengguna" from public."Pengguna" where email = x ->> 'peninjau'), x ->> 'status',
              x ->> 'catatan', x ->> 'alasanTolak', public.wib(x ->> 'diputuskan'));
    end if;
    n_baru := n_baru + 1;
  end loop;

  if not exists (select 1 from public."Notifikasi") then
    insert into public."Notifikasi" ("idPengguna", "nomorPengajuan", jenis, pesan, kanal, "waktuKirim", "statusKirim", "statusBaca")
    select u."idPengguna", n ->> 'nomor', n ->> 'jenis', left((n ->> 'judul') || E'\n' || (n ->> 'isi'), 255), 'Aplikasi',
           public.wib(n ->> 'waktu'), 'Terkirim', (n ->> 'baca')::boolean
    from jsonb_array_elements(p -> 'notifikasi') n
    join public."Pengguna" u on u.email = n ->> 'email'
    where exists (select 1 from public."Peminjaman" where "nomorPengajuan" = n ->> 'nomor')
    order by (n ->> 'waktu');
  end if;
  return n_baru || ' pengajuan baru';
end;
$$;
revoke execute on function public."isiDataContoh" from public, anon, authenticated;
grant execute on function public."isiDataContoh" to service_role;

-- hak akses fungsi
revoke execute on function public."idSaya", public."bacaRole", public."verifikasiAkun", public."validasiDataPendaftaran", public.gedung_kelolaan, public.ruangan_universitas, public.peninjau,
  public.bentrok, public.kirim_notifikasi, public."simpanPengajuan", public."periksaBatasPembatalan", public."batalkanPeminjaman",
  public."simpanKeputusan", public."periksaBatasWaktu", public."simpanDataRuangan", public."hapusRuangan", public."simpanNomorTelepon",
  public."simpanKanalNotifikasi", public."tandaiNotifikasiDibaca", public."unduhRekap"
  from public, anon;
revoke execute on function public.kirim_notifikasi from authenticated;
grant execute on function public."verifikasiAkun", public."validasiDataPendaftaran" to anon, authenticated;
grant execute on function public."idSaya", public."bacaRole", public.gedung_kelolaan, public.ruangan_universitas, public.peninjau,
  public.bentrok, public."simpanPengajuan", public."periksaBatasPembatalan", public."batalkanPeminjaman",
  public."simpanKeputusan", public."periksaBatasWaktu", public."simpanDataRuangan", public."hapusRuangan", public."simpanNomorTelepon",
  public."simpanKanalNotifikasi", public."tandaiNotifikasiDibaca", public."unduhRekap"
  to authenticated;

-- RLS: semua tabel hanya bisa dibaca, ubah data lewat fungsi
do $$
declare t text;
begin
  foreach t in array array['Pengguna', 'Peminjam', 'Mahasiswa', 'DosenPegawai', 'Admin', 'AdminGedungFakultas', 'AdminPusatPimpinan',
                           'Gedung', 'Ruangan', 'Fasilitas', 'FotoRuangan', 'SlotJadwal', 'Peminjaman', 'SuratPermohonan',
                           'Persetujuan', 'Notifikasi', 'RekapPenggunaan', 'LogSistem'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke insert, update, delete on public.%I from anon, authenticated', t);
    execute format('drop policy if exists "baca" on public.%I', t);
    if t not in ('Notifikasi', 'RekapPenggunaan', 'LogSistem') then
      execute format('create policy "baca" on public.%I for select to authenticated using (true)', t);
    end if;
  end loop;
end $$;

revoke select on public."Pengguna" from anon, authenticated;
grant select ("idPengguna", nama, email, role, "statusAkun") on public."Pengguna" to authenticated;

create policy "baca" on public."Notifikasi" for select to authenticated
  using ("idPengguna" = public."idSaya"() and kanal = 'Aplikasi');
create policy "baca" on public."RekapPenggunaan" for select to authenticated
  using ("idPengguna" = public."idSaya"());

-- storage surat dan foto ruangan
insert into storage.buckets (id, name, public)
values ('letters', 'letters', false), ('room-photos', 'room-photos', true)
on conflict (id) do nothing;

drop policy if exists "unggah surat ke folder sendiri" on storage.objects;
create policy "unggah surat ke folder sendiri" on storage.objects for insert to authenticated
  with check (bucket_id = 'letters' and (storage.foldername(name))[1] = (select auth.uid()::text));

drop policy if exists "baca surat" on storage.objects;
create policy "baca surat" on storage.objects for select to authenticated
  using (bucket_id = 'letters' and (
    (storage.foldername(name))[1] = (select auth.uid()::text)
    or (select public."bacaRole"()) in ('AdminGedungFakultas', 'AdminPusatPimpinan')
  ));

drop policy if exists "admin unggah foto ruangan" on storage.objects;
create policy "admin unggah foto ruangan" on storage.objects for insert to authenticated
  with check (bucket_id = 'room-photos' and (select public."bacaRole"()) = 'AdminGedungFakultas');

drop policy if exists "admin lihat foto ruangan" on storage.objects;
create policy "admin lihat foto ruangan" on storage.objects for select to authenticated
  using (bucket_id = 'room-photos' and (select public."bacaRole"()) = 'AdminGedungFakultas');
drop policy if exists "admin hapus foto ruangan" on storage.objects;
create policy "admin hapus foto ruangan" on storage.objects for delete to authenticated
  using (bucket_id = 'room-photos' and (select public."bacaRole"()) = 'AdminGedungFakultas');

-- realtime
do $$
begin
  begin alter publication supabase_realtime add table public."Peminjaman"; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public."Persetujuan"; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public."Ruangan"; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public."Notifikasi"; exception when duplicate_object then null; end;
end $$;

-- pindahkan akun admin lama ke domain admin
do $$
declare r record;
begin
  for r in
    select email as lama,
           case when email = 'admin.pusat@telkomuniversity.ac.id' then 'pimpinan@adminpusat.telkomuniversity.ac.id'
                else regexp_replace(email, '^admin\.([a-z]+)@telkomuniversity\.ac\.id$', '\1@admingedung.telkomuniversity.ac.id') end as baru
    from public."Pengguna"
    where role in ('AdminGedungFakultas', 'AdminPusatPimpinan')
      and email ~ '^admin\.(ku|tult|fif|fte|fri|feb|fkb|fik|fit|pasca|kemahasiswaan|pusat)@telkomuniversity\.ac\.id$'
  loop
    continue when exists (select 1 from public."Pengguna" where email = r.baru)
               or exists (select 1 from auth.users where lower(email) = r.baru);
    update auth.users set email = r.baru where lower(email) = r.lama;
    if to_regclass('auth.identities') is not null then
      execute 'update auth.identities set identity_data = jsonb_set(identity_data, ''{email}'', to_jsonb($1::text))
               where provider = ''email'' and lower(identity_data ->> ''email'') = $2' using r.baru, r.lama;
    end if;
    update public."Pengguna" set email = r.baru where email = r.lama;
  end loop;
end $$;

-- hapus akun contoh Kesya dan Iwan, pengajuannya pindah ke akun contoh lain
do $$
declare r record; lama int; baru int;
begin
  for r in select * from (values
      ('kesya.tesalonika@student.telkomuniversity.ac.id', 'nazla.harahap@student.telkomuniversity.ac.id'),
      ('iwan.abadi@telkomuniversity.ac.id', 'fif@telkomuniversity.ac.id')) v(hapus, pindah)
  loop
    select "idPengguna" into lama from public."Pengguna" where email = r.hapus;
    select "idPengguna" into baru from public."Pengguna" where email = r.pindah;
    if lama is not null then
      if baru is not null then
        update public."Peminjaman" set "idPengguna" = baru where "idPengguna" = lama;
        update public."Notifikasi" set "idPengguna" = baru where "idPengguna" = lama;
      else
        delete from public."Peminjaman" where "idPengguna" = lama;
      end if;
      delete from public."Pengguna" where "idPengguna" = lama;
    end if;
    delete from auth.users where lower(email) = r.hapus;
  end loop;
end $$;

-- UC-14 jalankan pengingat tiap jam (pg_cron)
do $cron$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron with schema pg_catalog;
    execute $q$select cron.schedule('siruang-periksa-batas-waktu', '0 * * * *', 'select public."periksaBatasWaktu"()')$q$;
  else
    raise notice 'pg_cron tidak tersedia: pengingat hanya dibuat saat admin membuka aplikasi.';
  end if;
exception when others then
  raise notice 'Penjadwal pg_cron belum terpasang (%). Aktifkan Cron di dashboard lalu jalankan ulang.', sqlerrm;
end
$cron$;
