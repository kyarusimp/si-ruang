// Data contoh: gedung, ruangan, akun, pengajuan
import { addDays, dateTiny, dayMonth, toISO, todayISO, weekday } from '@/lib/time';
import type { Booking, BookingStatus, Building, DB, Level, Notification, Room, User } from './types';

export const DB_VERSION = 10;

export const DEMO_PASSWORD = 'siruang2026';

const GROUPS: [string, string[]][] = [
  ['Gedung kuliah umum', ['KU3', 'KU1', 'KU2', 'TULT']],
  ['Fakultas Informatika', ['D', 'E', 'F']],
  ['Fakultas Teknik Elektro', ['N', 'O', 'P']],
  ['Fakultas Rekayasa Industri', ['C']],
  ['Fakultas Ekonomi dan Bisnis', ['MIOSSU', 'MARATUA', 'MANTERAWU']],
  ['Fakultas Komunikasi dan Bisnis', ['KAWALUSU', 'INTATA']],
  ['Fakultas Industri Kreatif', ['SEBATIK']],
  ['Fakultas Ilmu Terapan', ['SELARU']],
  ['Pascasarjana', ['G']],
  ['Rektorat & kemahasiswaan', ['BANGKIT', 'KARAWEIRA']],
  ['Aula & auditorium', ['TUCH', 'DAMAR', 'PELAMPONG']],
];

const NAMES: Record<string, string> = {
  KU1: 'Cacuk Sudarijanto A',
  KU2: 'Cacuk Sudarijanto B',
  KU3: 'GKU Tokong Nanas',
  TULT: 'Telkom University Landmark Tower',
  TUCH: 'Telkom University Convention Hall',
  DAMAR: 'Gedung Damar',
  PELAMPONG: 'Gedung Pelampong',
  D: 'Gedung Panambulai',
  E: 'Gedung Kultubai Utara',
  F: 'Gedung Kultubai Selatan',
  N: 'Gedung Barung',
  O: 'Gedung Ararkula',
  P: 'Gedung Deli',
  C: 'Gedung Karang',
  G: 'Gedung Panehan',
  MIOSSU: 'Gedung Miossu',
  MARATUA: 'Gedung Maratua',
  MANTERAWU: 'Gedung Manterawu',
  KAWALUSU: 'Gedung Kawalusu',
  INTATA: 'Gedung Intata',
  SEBATIK: 'Gedung Sebatik',
  SELARU: 'Gedung Selaru',
  BANGKIT: 'Gedung Bangkit',
  KARAWEIRA: 'Gedung Karaweira',
};

const bid = (code: string) => code.toLowerCase();

const buildings: Building[] = GROUPS.flatMap(([group, codes]) => codes.map((code) => ({ id: bid(code), code, name: NAMES[code], group })));

export const UNITS: { id: string; name: string; codes: string[]; email: string }[] = [
  { id: 'gku', name: 'Gedung Kuliah Umum', codes: ['KU1', 'KU2', 'KU3'], email: 'ku@admingedung.telkomuniversity.ac.id' },
  { id: 'tult', name: 'TULT', codes: ['TULT'], email: 'tult@admingedung.telkomuniversity.ac.id' },
  { id: 'fif', name: 'Fakultas Informatika', codes: ['D', 'E', 'F'], email: 'fif@admingedung.telkomuniversity.ac.id' },
  { id: 'fte', name: 'Fakultas Teknik Elektro', codes: ['N', 'O', 'P'], email: 'fte@admingedung.telkomuniversity.ac.id' },
  { id: 'fri', name: 'Fakultas Rekayasa Industri', codes: ['C'], email: 'fri@admingedung.telkomuniversity.ac.id' },
  { id: 'feb', name: 'Fakultas Ekonomi dan Bisnis', codes: ['MIOSSU', 'MARATUA', 'MANTERAWU'], email: 'feb@admingedung.telkomuniversity.ac.id' },
  { id: 'fkb', name: 'Fakultas Komunikasi dan Bisnis', codes: ['KAWALUSU', 'INTATA'], email: 'fkb@admingedung.telkomuniversity.ac.id' },
  { id: 'fik', name: 'Fakultas Industri Kreatif', codes: ['SEBATIK'], email: 'fik@admingedung.telkomuniversity.ac.id' },
  { id: 'fit', name: 'Fakultas Ilmu Terapan', codes: ['SELARU'], email: 'fit@admingedung.telkomuniversity.ac.id' },
  { id: 'pasca', name: 'Pascasarjana', codes: ['G'], email: 'pasca@admingedung.telkomuniversity.ac.id' },
  { id: 'kmhs', name: 'Kemahasiswaan', codes: ['KARAWEIRA'], email: 'kemahasiswaan@admingedung.telkomuniversity.ac.id' },
];

const peminjam: User[] = (
  [
  { id: 'u-nazla', name: 'Nazla Zaskya Mouzha Harahap', email: 'nazla.harahap@student.telkomuniversity.ac.id', kind: 'mhs', idNumber: '103012500405', unit: 'S1 Informatika' },
  { id: 'u-adnafika', name: 'Adnafika Hanina Ridwan', email: 'adnafika.ridwan@student.telkomuniversity.ac.id', kind: 'mhs', idNumber: '103012530002', unit: 'S1 Informatika' },
  { id: 'u-himaif', name: 'HIMA IF', email: 'hima.if@student.telkomuniversity.ac.id', kind: 'org', idNumber: '', unit: 'Himpunan Mahasiswa S1 Informatika' },
  { id: 'u-himads', name: 'HIMA DS', email: 'hima.ds@student.telkomuniversity.ac.id', kind: 'org', idNumber: '', unit: 'Himpunan Mahasiswa Data Science' },
  { id: 'u-bem', name: 'BEM KEMA Telkom University', email: 'bem.kema@student.telkomuniversity.ac.id', kind: 'org', idNumber: '', unit: 'Organisasi mahasiswa' },
  { id: 'u-fif', name: 'Fakultas Informatika', email: 'fif@telkomuniversity.ac.id', kind: 'unit', idNumber: '', unit: 'Unit kerja' },
  { id: 'u-fte', name: 'Fakultas Teknik Elektro', email: 'fte@telkomuniversity.ac.id', kind: 'unit', idNumber: '', unit: 'Unit kerja' },
  ] as Omit<User, 'role' | 'password'>[]
).map((u) => ({ ...u, role: 'peminjam' as const, password: DEMO_PASSWORD }));

const admins: User[] = UNITS.map((x) => ({
  id: `u-admin-${x.id}`,
  name: `Admin ${x.name}`,
  email: x.email,
  password: DEMO_PASSWORD,
  role: 'admin_gedung' as const,
  unit: x.name,
  idNumber: '',
  buildingIds: x.codes.map(bid),
}));

const pusat: User = { id: 'u-pusat', name: 'Admin Pusat', email: 'pimpinan@adminpusat.telkomuniversity.ac.id', password: DEMO_PASSWORD, role: 'pimpinan', unit: 'Admin Pusat/Pimpinan', idNumber: '' };

const users: User[] = [...peminjam, ...admins, pusat];

export const DEMO_ACCOUNTS: { group: string; label: string; sub: string; email: string }[] = [
  { group: 'Admin Pusat', label: 'Admin Pusat', sub: 'Pimpinan', email: 'pimpinan@adminpusat.telkomuniversity.ac.id' },
  ...UNITS.map((x) => ({
    group: 'Admin Gedung/Fakultas',
    label: x.name,
    sub: x.codes.map((c) => (/^KU/.test(c) ? c : NAMES[c].replace('Gedung ', '').replace('Telkom University ', ''))).join(', '),
    email: x.email,
  })),
];

type R0 = { code: string; b: string; floor: number; cap: number; active: boolean; type: string; facs: string[]; photos: number; univ?: boolean; note?: string };
const R: R0[] = [
  { code: 'KU1.02.08', b: 'KU1', floor: 2, cap: 40, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC', 'Papan tulis'], photos: 2 },
  { code: 'KU1.02.10', b: 'KU1', floor: 2, cap: 40, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC', 'Papan tulis'], photos: 2 },
  { code: 'KU2.03.01', b: 'KU2', floor: 3, cap: 80, active: true, type: 'Ruang kelas besar', facs: ['Proyektor', 'AC', 'Sound system', 'Mikrofon'], photos: 3 },
  { code: 'KU3.04.13', b: 'KU3', floor: 4, cap: 50, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC', 'Papan tulis', 'Sound system'], photos: 3 },
  { code: 'KU3.04.15', b: 'KU3', floor: 4, cap: 50, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC', 'Sound system'], photos: 3 },
  { code: 'KU3.04.17', b: 'KU3', floor: 4, cap: 50, active: false, type: 'Ruang kelas', facs: ['Proyektor', 'Papan tulis'], photos: 1, note: 'Perbaikan AC' },
  { code: 'KU3.06.10', b: 'KU3', floor: 6, cap: 50, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC', 'Papan tulis'], photos: 2 },
  { code: 'KU3.09.02', b: 'KU3', floor: 9, cap: 100, active: true, type: 'Auditorium seminar', facs: ['Proyektor', 'AC', 'Sound system', 'Mikrofon'], photos: 4 },
  { code: 'TULT 0604', b: 'TULT', floor: 6, cap: 40, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC', 'Papan tulis'], photos: 2 },
  { code: 'D201', b: 'D', floor: 2, cap: 40, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC', 'Papan tulis'], photos: 2 },
  { code: 'E301', b: 'E', floor: 3, cap: 40, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC', 'Papan tulis'], photos: 2 },
  { code: 'F202', b: 'F', floor: 2, cap: 30, active: true, type: 'Ruang diskusi', facs: ['Layar TV', 'AC'], photos: 2 },
  { code: 'N205', b: 'N', floor: 2, cap: 40, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC'], photos: 2 },
  { code: 'O104', b: 'O', floor: 1, cap: 40, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC'], photos: 1 },
  { code: 'P301', b: 'P', floor: 3, cap: 50, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC', 'Sound system'], photos: 2 },
  { code: 'C203', b: 'C', floor: 2, cap: 40, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC'], photos: 2 },
  { code: 'G105', b: 'G', floor: 1, cap: 30, active: true, type: 'Ruang seminar', facs: ['Proyektor', 'AC', 'Mikrofon'], photos: 2 },
  { code: 'Miossu 302', b: 'MIOSSU', floor: 3, cap: 40, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC'], photos: 2 },
  { code: 'Maratua 201', b: 'MARATUA', floor: 2, cap: 40, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC'], photos: 1 },
  { code: 'Manterawu 401', b: 'MANTERAWU', floor: 4, cap: 20, active: true, type: 'Ruang rapat', facs: ['Layar TV', 'AC'], photos: 2 },
  { code: 'Kawalusu 202', b: 'KAWALUSU', floor: 2, cap: 40, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC'], photos: 2 },
  { code: 'Intata 105', b: 'INTATA', floor: 1, cap: 30, active: true, type: 'Studio', facs: ['Lampu studio', 'AC'], photos: 2 },
  { code: 'Sebatik 204', b: 'SEBATIK', floor: 2, cap: 35, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC'], photos: 2 },
  { code: 'Selaru 301', b: 'SELARU', floor: 3, cap: 40, active: true, type: 'Ruang kelas', facs: ['Proyektor', 'AC'], photos: 2 },
  { code: 'Ruang Rapat Bangkit', b: 'BANGKIT', floor: 2, cap: 30, active: true, type: 'Ruang rapat', facs: ['Layar TV', 'AC', 'Mikrofon'], univ: true, photos: 2 },
  { code: 'Aula Karaweira', b: 'KARAWEIRA', floor: 1, cap: 150, active: true, type: 'Aula', facs: ['Sound system', 'Mikrofon'], photos: 2 },
  { code: 'Convention Hall', b: 'TUCH', floor: 1, cap: 1500, active: true, type: 'Aula', facs: ['Panggung', 'Sound system', 'Mikrofon', 'AC'], univ: true, photos: 3 },
  { code: 'Gedung Damar', b: 'DAMAR', floor: 1, cap: 500, active: true, type: 'Auditorium', facs: ['Panggung', 'Sound system', 'Mikrofon', 'AC'], univ: true, photos: 3 },
  { code: 'Gedung Pelampong', b: 'PELAMPONG', floor: 1, cap: 800, active: true, type: 'Gedung serba guna', facs: ['Panggung', 'Sound system'], univ: true, photos: 2 },
];

export const roomIdOf = (code: string) => code.toLowerCase().replace(/[^a-z0-9]+/g, '-');

const FASILITAS_KELAS = ['Proyektor', 'AC', 'Papan tulis'];
const FASILITAS_AUD = ['Proyektor', 'AC', 'Sound system', 'Mikrofon'];
type Pola = 'ku' | 'tult' | 'huruf' | 'kata';
const TAMBAHAN: [string, number, number, number, number, Pola, boolean][] = [
  ['KU3', 1, 8, 4, 50, 'ku', false],
  ['KU3', 9, 10, 4, 100, 'ku', true],
  ['KU1', 1, 3, 4, 40, 'ku', false],
  ['KU2', 1, 3, 4, 40, 'ku', false],
  ['TULT', 2, 19, 5, 40, 'tult', false],
  ['D', 1, 3, 1, 40, 'huruf', false],
  ['E', 1, 3, 1, 40, 'huruf', false],
  ['F', 1, 3, 1, 40, 'huruf', false],
  ['N', 1, 3, 1, 40, 'huruf', false],
  ['O', 1, 3, 1, 40, 'huruf', false],
  ['P', 1, 3, 1, 40, 'huruf', false],
  ['C', 1, 3, 1, 40, 'huruf', false],
  ['G', 1, 3, 1, 40, 'huruf', false],
  ['MIOSSU', 1, 3, 1, 40, 'kata', false],
  ['MARATUA', 1, 5, 1, 40, 'kata', false],
  ['MANTERAWU', 1, 4, 1, 40, 'kata', false],
  ['KAWALUSU', 1, 3, 1, 40, 'kata', false],
  ['INTATA', 1, 3, 1, 40, 'kata', false],
  ['SEBATIK', 1, 3, 1, 40, 'kata', false],
  ['SELARU', 1, 3, 1, 40, 'kata', false],
];

const FASILITAS_RAPAT = ['Layar TV', 'AC', 'Mikrofon'];
// ruang non-kelas di TULT: serbaguna, rapat dan sidang
const TULT_KHUSUS: [string, number, number, string, string[]][] = [
  ['TULT 0101', 1, 100, 'Ruang serbaguna', FASILITAS_AUD],
  ['TULT 0102', 1, 100, 'Ruang serbaguna', FASILITAS_AUD],
  ['TULT 0506', 5, 20, 'Ruang rapat', FASILITAS_RAPAT],
  ['TULT 1006', 10, 20, 'Ruang rapat', FASILITAS_RAPAT],
  ['TULT 1506', 15, 20, 'Ruang rapat', FASILITAS_RAPAT],
  ['TULT 2001', 20, 20, 'Ruang sidang', FASILITAS_RAPAT],
  ['TULT 2002', 20, 20, 'Ruang rapat', FASILITAS_RAPAT],
  ['TULT 2003', 20, 80, 'Ruang serbaguna', FASILITAS_AUD],
];

const dua = (n: number) => String(n).padStart(2, '0');
const namaRuang = (g: string, lantai: number, no: number, pola: Pola) =>
  pola === 'ku' ? `${g}.${dua(lantai)}.${dua(no)}`
  : pola === 'tult' ? `TULT ${dua(lantai)}${dua(no)}`
  : pola === 'huruf' ? `${g}${lantai}${dua(no)}`
  : `${g[0]}${g.slice(1).toLowerCase()} ${lantai}${dua(no)}`;

// ruangan tambahan, sama dengan yang dimasukkan ke database; tidak dipakai untuk pengajuan contoh
const ada = new Set(R.map((r) => r.code.toLowerCase()));
const EXTRA: R0[] = TAMBAHAN.flatMap(([b, dari, sampai, jml, cap, pola, aud]) => {
  const out: R0[] = [];
  for (let lantai = dari; lantai <= sampai; lantai++) {
    for (let no = 1; no <= jml; no++) {
      const code = namaRuang(b, lantai, no, pola);
      if (ada.has(code.toLowerCase())) continue;
      ada.add(code.toLowerCase());
      out.push({ code, b, floor: lantai, cap, active: true, type: aud ? 'Auditorium seminar' : 'Ruang kelas', facs: aud ? FASILITAS_AUD : FASILITAS_KELAS, photos: 2 });
    }
  }
  return out;
});
for (const [code, floor, cap, type, facs] of TULT_KHUSUS) {
  if (ada.has(code.toLowerCase())) continue;
  ada.add(code.toLowerCase());
  EXTRA.push({ code, b: 'TULT', floor, cap, active: true, type, facs, photos: 2 });
}

const rooms: Room[] = [...R, ...EXTRA].map((r) => ({
  id: roomIdOf(r.code),
  name: r.code,
  buildingId: bid(r.b),
  floor: r.floor,
  capacity: r.cap,
  facilities: r.facs,
  status: r.active ? 'aktif' : 'perbaikan',
  photos: Array.from({ length: r.photos }, (_, i) => `sample:${i + 1}`),
  type: r.type,
  univ: !!r.univ,
  note: r.note,
}));

const STATUS: Record<string, BookingStatus> = { pending: 'menunggu', ok: 'disetujui', no: 'ditolak', cancel: 'dibatalkan' };
const userByEmail = (e: string) => users.find((u) => u.email === e)!;

function reviewerOf(roomCode: string, level: Level) {
  if (level === 'universitas') return pusat;
  const r = R.find((x) => x.code === roomCode)!;
  const unit = UNITS.find((x) => x.codes.includes(r.b));
  return unit ? admins.find((a) => a.email === unit.email)! : pusat;
}

type Raw = {
  email: string;
  title: string;
  room: string;
  date: string;
  a: number;
  b: number;
  pax: number;
  status: string;
  level?: 'fak' | 'univ';
  note?: string;
  reason?: string;
  created: string;
  decided?: string;
};

const at = (date: string, hm = '10.00') => {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = hm.split('.').map(Number);
  return new Date(y, m - 1, d, h, mi).getTime();
};

function seedBookings(T: string): Raw[] {
  const NZ = 'nazla.harahap@student.telkomuniversity.ac.id';
  const HI = 'hima.if@student.telkomuniversity.ac.id';
  const FIF = 'fif@telkomuniversity.ac.id';
  const BEM = 'bem.kema@student.telkomuniversity.ac.id';
  const FTE = 'fte@telkomuniversity.ac.id';
  const list: Raw[] = [];
  type Mk = Omit<Raw, 'date' | 'created' | 'decided'> & { d: number; c: number; ct?: string; dc?: number; dt?: string };
  const mk = (o: Mk) => {
    const { d, c, ct, dc, dt, ...rest } = o;
    list.push({
      ...rest,
      date: addDays(T, d),
      created: `${addDays(T, c)}|${ct ?? '10.00'}`,
      decided: dc !== undefined ? `${addDays(T, dc)}|${dt ?? '09.00'}` : undefined,
    });
  };

  mk({ email: NZ, title: 'Belajar Bersama Struktur Data', room: 'KU3.04.13', d: 2, a: 13, b: 15, pax: 24, status: 'pending', c: 0, ct: '09.12' });
  mk({ email: NZ, title: 'Diskusi Kelompok Pecinta APPL', room: 'KU1.02.08', d: 3, a: 10, b: 12, pax: 3, status: 'ok', c: -5, ct: '16.45', dc: -2, dt: '10.15', note: 'Mohon rapikan kursi setelah kegiatan.' });
  mk({ email: NZ, title: 'Persiapan UTS Teori Bahasa dan Automata', room: 'KU2.03.01', d: -18, a: 15.5, b: 17.5, pax: 30, status: 'ok', c: -22, dc: -20 });
  mk({ email: NZ, title: 'Rapat Kelompok Pecinta APPL', room: 'KU1.02.08', d: -31, a: 13, b: 14, pax: 3, status: 'cancel', c: -36, dc: -33, dt: '20.10', reason: 'Jadwal kegiatan berubah.' });
  mk({ email: NZ, title: 'Latihan Roleplay Sistem Operasi', room: 'KU3.04.15', d: -40, a: 16, b: 18, pax: 6, status: 'no', c: -44, dc: -42, reason: 'Ruangan dipakai kegiatan lain pada jam yang sama.' });
  mk({ email: FIF, title: 'Kuliah Pengganti IF-49-09', room: 'KU2.03.01', d: 3, a: 13, b: 15, pax: 38, status: 'pending', c: -4, ct: '14.20' });
  mk({ email: NZ, title: 'Latihan Presentasi Project APPL', room: 'KU3.04.15', d: 1, a: 9, b: 11, pax: 3, status: 'pending', c: -1, ct: '20.03' });
  mk({ email: HI, title: 'Pelatihan Pengurus HIMA IF', room: 'KU3.04.13', d: 5, a: 8, b: 12, pax: 35, status: 'pending', c: 0, ct: '09.40' });
  mk({ email: FIF, title: 'Kuliah Pengganti IF-49-09', room: 'KU3.04.13', d: 2, a: 7.5, b: 9.5, pax: 38, status: 'ok', c: -6, dc: -5 });
  mk({ email: HI, title: 'Rapat Pengurus HIMA IF', room: 'KU3.04.13', d: 2, a: 18.5, b: 20.5, pax: 28, status: 'ok', c: -7, dc: -6 });
  mk({ email: HI, title: 'Rapat Pleno HIMA IF', room: 'KU3.04.15', d: 2, a: 15, b: 17, pax: 45, status: 'no', c: -7, dc: -6, reason: 'Ruangan dipakai kegiatan lain pada jam yang sama.' });
  mk({ email: FIF, title: 'Sosialisasi Kerja Praktik', room: 'KU3.04.15', d: 2, a: 15, b: 17, pax: 48, status: 'ok', c: -9, dc: -8 });
  mk({ email: FIF, title: 'Kuliah Pengganti IF-49-09', room: 'KU3.04.13', d: 0, a: 9, b: 11, pax: 38, status: 'ok', c: -6, dc: -5 });
  mk({ email: HI, title: 'Rapat Pengurus HIMA IF', room: 'KU3.04.13', d: 0, a: 15, b: 17, pax: 26, status: 'ok', c: -5, dc: -4 });
  mk({ email: FIF, title: 'Sosialisasi Kerja Praktik', room: 'KU2.03.01', d: 0, a: 8, b: 12, pax: 72, status: 'ok', c: -10, dc: -9 });
  mk({ email: FIF, title: 'Kuliah Pengganti IF-49-09', room: 'TULT 0604', d: 0, a: 10, b: 12, pax: 38, status: 'ok', c: -6, dc: -5 });
  mk({ email: 'hima.ds@student.telkomuniversity.ac.id', title: 'Study Group HIMA DS', room: 'E301', d: 2, a: 10, b: 12, pax: 30, status: 'pending', c: -1, ct: '19.20' });
  mk({ email: FIF, title: 'Asistensi Tugas Besar', room: 'TULT 0604', d: 3, a: 15, b: 17, pax: 35, status: 'pending', c: -3, ct: '08.40' });
  mk({ email: NZ, title: 'Kerja Kelompok', room: 'Miossu 302', d: 1, a: 13, b: 15, pax: 6, status: 'pending', c: 0, ct: '07.55' });
  mk({ email: FIF, title: 'Seminar Nasional Teknologi Informasi', room: 'Convention Hall', d: 12, a: 8, b: 15, pax: 420, level: 'univ', status: 'pending', c: -7, ct: '13.05' });
  mk({ email: BEM, title: 'Pembukaan Pekan Olahraga Mahasiswa', room: 'Gedung Pelampong', d: 10, a: 15.5, b: 18, pax: 650, level: 'univ', status: 'pending', c: -3, ct: '11.48' });
  mk({ email: FTE, title: 'Kuliah Umum Keamanan Siber', room: 'Gedung Damar', d: 16, a: 9, b: 12, pax: 300, level: 'univ', status: 'pending', c: -1, ct: '15.10' });

  let s = 20261123;
  const rnd = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  const POOL: [string, string[]][] = [
    [HI, ['Rapat Pengurus HIMA IF', 'Rapat Kepanitiaan HIMA IF']],
    ['hima.ds@student.telkomuniversity.ac.id', ['Study Group HIMA DS', 'Rapat Pengurus HIMA DS']],
    [FIF, ['Seminar Kerja Praktik', 'Sosialisasi Kerja Praktik']],
    [NZ, ['Kerja Kelompok']],
    ['adnafika.ridwan@student.telkomuniversity.ac.id', ['Kerja Kelompok']],
  ];
  const UNIV: [string, string][] = [
    [BEM, 'Rapat Besar BEM KEMA'],
    [FIF, 'Wisuda Fakultas Informatika'],
    [FTE, 'Seminar Teknologi Elektro'],
  ];
  const busy = (room: string, date: string, a: number, b: number) =>
    list.some((x) => x.room === room && x.date === date && x.status !== 'no' && x.status !== 'cancel' && x.a < b && x.b > a);
  const reg = R.filter((r) => !r.univ && r.active).map((r) => r.code);
  for (let d = -95; d <= 21; d++) {
    const date = addDays(T, d);
    if (weekday(date) === 0) continue;
    reg.forEach((room) => {
      const core = /^(KU|TULT)/.test(room);
      const tries = d < 0 ? (core ? 5 : 2) : d === 0 ? 0 : core ? 2 : 1;
      const p = d < 0 ? (core ? 0.6 : 0.45) : 0.3;
      for (let t = 0; t < tries; t++) {
        if (rnd() > p) continue;
        const a = [7, 9, 10, 13, 15, 16, 18][Math.floor(rnd() * 7)];
        const b = a + 2;
        if (busy(room, date, a, b)) continue;
        const [email, titles] = POOL[Math.floor(rnd() * POOL.length)];
        const r = rnd();
        const status = d < 0 ? (r < 0.84 ? 'ok' : r < 0.93 ? 'no' : 'cancel') : 'ok';
        list.push({
          email,
          title: titles[Math.floor(rnd() * titles.length)],
          room,
          date,
          a,
          b,
          pax: 10 + Math.floor(rnd() * 30),
          status,
          reason: status === 'no' ? 'Ruangan dipakai kegiatan lain pada jam yang sama.' : status === 'cancel' ? 'Kegiatan dibatalkan.' : undefined,
          created: `${addDays(date, -5)}|10.00`,
          decided: `${addDays(date, -4)}|09.00`,
        });
      }
    });
    ['Convention Hall', 'Gedung Damar', 'Gedung Pelampong'].forEach((room) => {
      if (d >= 0 || rnd() > 0.07) return;
      const [email, title] = UNIV[Math.floor(rnd() * UNIV.length)];
      list.push({
        email,
        title,
        room,
        date,
        a: 8,
        b: 14,
        pax: 200 + Math.floor(rnd() * 250),
        status: 'ok',
        level: 'univ',
        created: `${addDays(date, -14)}|10.00`,
        decided: `${addDays(date, -10)}|09.00`,
      });
    });
  }
  return list.sort((x, y) => (x.created < y.created ? -1 : 1));
}

function toBookings(raw: Raw[]): Booking[] {
  const per: Record<string, number> = {};
  return raw.map((x) => {
    const [cDate, cTime] = x.created.split('|');
    const key = cDate.slice(2).replace(/-/g, '');
    per[key] = (per[key] ?? 0) + 1;
    const user = userByEmail(x.email);
    const level: Level = x.level === 'univ' ? 'universitas' : 'gedung';
    const status = STATUS[x.status];
    const decided = x.decided ? at(...(x.decided.split('|') as [string, string])) : undefined;
    return {
      id: `SR-${key}-${String(per[key] + 10).padStart(4, '0')}`,
      roomId: roomIdOf(x.room),
      userId: user.id,
      title: x.title,
      org: user.name,
      level,
      date: x.date,
      start: Math.round(x.a * 60),
      end: Math.round(x.b * 60),
      participants: x.pax,
      letter: { name: `Surat_Permohonan_${x.room.replace(/\s+/g, '')}.pdf`, size: 280_000 + ((x.pax * 7919) % 600_000), uri: null },
      status,
      createdAt: at(cDate, cTime),
      reviewedAt: status === 'disetujui' || status === 'ditolak' ? decided : undefined,
      reviewerId: status === 'disetujui' || status === 'ditolak' ? reviewerOf(x.room, level).id : undefined,
      rejectReason: status === 'ditolak' ? x.reason : undefined,
      reviewNote: status === 'disetujui' ? x.note : undefined,
      cancelledAt: status === 'dibatalkan' ? decided : undefined,
      cancelReason: status === 'dibatalkan' ? (x.reason ?? 'Kegiatan dibatalkan.') : undefined,
    };
  });
}

function seedNotifications(bookings: Booking[], T: string): Notification[] {
  const out: Notification[] = [];
  const readBefore = at(addDays(T, -2), '00.00');
  const recent = at(addDays(T, -30), '00.00');
  const push = (userId: string, title: string, body: string, b: Booking, ts: number) =>
    out.push({ id: `n-${out.length + 1}`, userId, title, body, bookingId: b.id, createdAt: ts, read: ts < readBefore });
  const roomName = (id: string) => rooms.find((r) => r.id === id)?.name ?? '';

  for (const b of bookings) {
    const mine = b.userId === 'u-nazla' || b.createdAt >= recent;
    if (!mine) continue;
    push(b.userId, 'Pengajuan terkirim', `${b.title} · ${roomName(b.roomId)}`, b, b.createdAt);
    if (b.status === 'disetujui' && b.reviewedAt)
      push(b.userId, 'Pengajuan disetujui', `${b.title} · ${roomName(b.roomId)}, ${dateTiny(b.date)}${b.reviewNote ? `. ${b.reviewNote}` : ''}`, b, b.reviewedAt);
    if (b.status === 'ditolak' && b.reviewedAt) push(b.userId, 'Pengajuan ditolak', `${b.title}. ${b.rejectReason ?? ''}`, b, b.reviewedAt);
    if (b.status === 'dibatalkan' && b.cancelledAt) push(b.userId, 'Peminjaman dibatalkan', `${b.title} · ${roomName(b.roomId)}${b.cancelReason ? `. Alasan: ${b.cancelReason}` : ''}`, b, b.cancelledAt);
  }

  const lateCutoff = at(addDays(T, -1), '00.00');
  for (const b of bookings.filter((x) => x.status === 'menunggu')) {
    const room = R.find((r) => roomIdOf(r.code) === b.roomId)!;
    const reviewer = reviewerOf(room.code, b.level);
    push(reviewer.id, 'Pengajuan baru', `${b.title} · ${room.code}, ${dateTiny(b.date)}.`, b, b.createdAt);
    if (b.createdAt < lateCutoff) {
      const place = room.univ ? NAMES[room.b] : room.code;
      push(reviewer.id, 'Pengingat: belum diproses', `${b.title} (${place}) menunggu sejak ${dayMonth(toISO(new Date(b.createdAt)))}.`, b, at(T, '08.00'));
    }
  }
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

export function createSeed(): DB {
  const T = todayISO();
  const bookings = toBookings(seedBookings(T));
  return {
    version: DB_VERSION,
    users,
    buildings,
    rooms,
    classes: [],
    bookings,
    notifications: seedNotifications(bookings, T),
    seq: 1000,
  };
}
