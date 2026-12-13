/// <reference types="node" />
// Isi data contoh ke Supabase (npm run seed)
import { createClient } from '@supabase/supabase-js';
import { existsSync } from 'node:fs';

import { createSeed, DEMO_PASSWORD, UNITS } from '../src/data/seed';
import type { Booking, User } from '../src/data/types';

if (existsSync('.env')) process.loadEnvFile('.env');

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secret) {
  console.error('Isi EXPO_PUBLIC_SUPABASE_URL dan SUPABASE_SECRET_KEY di file .env dulu.');
  process.exit(1);
}

const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const seed = createSeed();

const UNIVERSITAS = ['TUCH', 'DAMAR', 'PELAMPONG', 'BANGKIT'];
const fakultasOf = (code: string) => (UNIVERSITAS.includes(code) ? 'Universitas' : (UNITS.find((u) => u.codes.includes(code))?.name ?? 'Universitas'));
const codeOfBuilding = new Map(seed.buildings.map((b) => [b.id, b.code]));

const SHORT: Record<string, string> = { 'Ruang Rapat Bangkit': 'BANGKIT-RR', 'Gedung Pelampong': 'PELAMPONG-01' };
const roomId = new Map(seed.rooms.map((r) => [r.id, SHORT[r.name] ?? (r.name.length <= 15 ? r.name : r.name.slice(0, 15))]));

const NOMOR_INDUK: Record<string, string> = {
  'u-himaif': 'ORG-HIMAIF',
  'u-himads': 'ORG-HIMADS',
  'u-bem': 'ORG-BEMKEMA',
  'u-fif': 'UNIT-FIF',
  'u-fte': 'UNIT-FTE',
};

function metadata(u: User) {
  if (u.role === 'admin_gedung') {
    const unit = UNITS.find((x) => `u-admin-${x.id}` === u.id)!;
    return { user: { name: u.name }, app: { peran: 'AdminGedungFakultas', gedung: unit.codes[0] } };
  }
  if (u.role === 'pimpinan') return { user: { name: u.name }, app: { peran: 'AdminPusatPimpinan', jabatan: 'Admin Pusat' } };
  return {
    user: { name: u.name, id_number: u.idNumber || NOMOR_INDUK[u.id], unit: u.unit, kind: u.kind ?? 'mhs', org: u.org ?? '' },
    app: { peran: 'Peminjam' },
  };
}

async function findUser(email: string) {
  for (let page = 1; page < 20; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (hit) return hit.id;
    if (data.users.length < 200) break;
  }
  return null;
}

const STATUS = { menunggu: 'Menunggu Persetujuan', disetujui: 'Disetujui', ditolak: 'Ditolak', dibatalkan: 'Dibatalkan' } as const;
const emailOf = new Map(seed.users.map((u) => [u.id, u.email]));
const roleOf = new Map(seed.users.map((u) => [u.id, u.role]));
const iso = (t?: number) => (t ? new Date(t).toISOString() : null);

function peminjaman(b: Booking) {
  return {
    nomor: b.id,
    email: emailOf.get(b.userId),
    ruangan: roomId.get(b.roomId),
    kegiatan: b.title,
    tingkat: b.level === 'universitas' ? 'Universitas' : 'Fakultas',
    tanggal: b.date,
    mulai: b.start,
    selesai: b.end,
    peserta: b.participants,
    status: STATUS[b.status],
    dibuat: iso(b.createdAt),
    diputuskan: iso(b.reviewedAt),
    peninjau: b.reviewerId ? emailOf.get(b.reviewerId) : null,
    catatan: b.reviewNote ?? null,
    alasanTolak: b.rejectReason ?? null,
    alasanBatal: b.status === 'dibatalkan' ? (b.cancelReason ?? 'Kegiatan dibatalkan.') : null,
    file: `contoh/${b.letter.name}`,
    ukuran: Math.max(1, b.letter.size),
  };
}

async function main() {
  const gedung = seed.buildings.map((b) => ({ id: b.code, nama: b.name, fakultas: fakultasOf(b.code) }));
  {
    const { error } = await db.rpc('isiDataContoh', { p: { gedung, ruangan: [], peminjaman: [], notifikasi: [] } });
    if (error) throw new Error(`gedung: ${error.message}`);
  }
  console.log(`✓ ${gedung.length} gedung`);

  for (const u of seed.users) {
    const m = metadata(u);
    const id = await findUser(u.email);
    if (!id) {
      const { error } = await db.auth.admin.createUser({
        email: u.email,
        password: u.password || DEMO_PASSWORD,
        email_confirm: true,
        user_metadata: m.user,
        app_metadata: m.app,
      });
      if (error) throw new Error(`${u.email}: ${error.message}`);
    } else {
      // akun sudah ada: samakan password dan lengkapi profil yang belum terbentuk
      const { error } = await db.auth.admin.updateUserById(id, { password: u.password || DEMO_PASSWORD, app_metadata: m.app, email_confirm: true });
      if (error) throw new Error(`${u.email}: ${error.message}`);
    }
    console.log(`✓ ${u.role.padEnd(12)} ${u.email}`);
  }

  const ruangan = seed.rooms.map((r) => ({
    id: roomId.get(r.id),
    gedung: codeOfBuilding.get(r.buildingId),
    nama: r.name,
    lantai: r.floor,
    kapasitas: r.capacity,
    status: r.status === 'aktif' ? 'Aktif' : 'Tidak Aktif',
    fasilitas: r.facilities,
    foto: r.photos,
  }));
  const notifikasi = seed.notifications
    .filter((n) => n.bookingId)
    .map((n) => ({
      email: emailOf.get(n.userId),
      nomor: n.bookingId,
      jenis: roleOf.get(n.userId) === 'peminjam' ? 'Keputusan' : 'Pengingat',
      judul: n.title,
      isi: n.body,
      waktu: iso(n.createdAt),
      baca: n.read,
    }));
  const semua = seed.bookings.map(peminjaman);
  let total = 0;
  for (let i = 0; i < semua.length; i += 400) {
    const last = i + 400 >= semua.length;
    const { data, error } = await db.rpc('isiDataContoh', {
      p: { gedung, ruangan: i === 0 ? ruangan : [], peminjaman: semua.slice(i, i + 400), notifikasi: last ? notifikasi : [] },
    });
    if (error) throw new Error(`data contoh: ${error.message}`);
    total += parseInt(String(data), 10) || 0;
  }
  console.log(`✓ ${ruangan.length} ruangan, ${total} pengajuan baru, ${notifikasi.length} notifikasi contoh`);
  // cek login tiap akun lewat fungsi yang sama dengan aplikasi
  const publik = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let gagal = 0;
  if (publik) {
    const app = createClient(url!, publik, { auth: { persistSession: false, autoRefreshToken: false } });
    console.log('\nCek login:');
    for (const u of seed.users) {
      const { data, error } = await app.rpc('verifikasiAkun', { p_email: u.email, p_password: u.password || DEMO_PASSWORD });
      if (error) gagal++;
      console.log(`${error ? '✗' : '✓'} ${u.email}  ${error ? error.message : data}`);
    }
  }
  console.log(gagal ? `\n${gagal} akun belum bisa login.` : `\nSelesai. Password semua akun contoh: ${DEMO_PASSWORD}`);
  if (gagal) process.exit(1);
}

main().catch((e) => {
  console.error('✗', e instanceof Error ? e.message : e);
  process.exit(1);
});
