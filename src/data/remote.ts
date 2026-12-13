// Ambil dan kirim data ke Supabase
import { friendly, readLocalFile, sb } from '@/lib/supabase';
import type { Booking, BookingStatus, Building, DB, Notification, Role, Room, User } from './types';
import { DB_VERSION } from './seed';

type PenggunaRow = { idPengguna: number; nama: string; email: string; role: 'Peminjam' | 'AdminGedungFakultas' | 'AdminPusatPimpinan' };
type PeminjamRow = { idPengguna: number; nomorInduk: string; noTelepon: string; kanalNotifikasi: 'Email' | 'WhatsApp' };
type MahasiswaRow = { idPengguna: number; programStudi: string; organisasi: string | null };
type DosenRow = { idPengguna: number; unitKerja: string; jabatan: string | null };
type AdminGedungRow = { idPengguna: number; idGedung: string };
type AdminPusatRow = { idPengguna: number; jabatanPimpinan: string };
type GedungRow = { idGedung: string; namaGedung: string; fakultas: string };
type RuanganRow = { idRuangan: string; idGedung: string; namaRuangan: string; lantai: number; kapasitas: number; statusRuangan: 'Aktif' | 'Tidak Aktif' };
type FasilitasRow = { idFasilitas: number; idRuangan: string | null; namaFasilitas: string };
type FotoRow = { idFoto: number; idRuangan: string; fileFoto: string };
type SlotRow = { idSlot: number; idRuangan: string; tanggal: string; jamMulai: string; jamSelesai: string; statusSlot: string };
type SuratRow = { namaFile: string; ukuranFile: number };
type PersetujuanRow = { idPengguna: number; keputusan: 'Disetujui' | 'Ditolak'; catatan: string | null; alasanPenolakan: string | null; tanggalKeputusan: string };
type PeminjamanRow = {
  nomorPengajuan: string; idPengguna: number; idSlot: number; namaKegiatan: string; tingkatKegiatan: 'Fakultas' | 'Universitas';
  jumlahPeserta: number; status: 'Menunggu Persetujuan' | 'Disetujui' | 'Ditolak' | 'Dibatalkan'; tanggalPengajuan: string;
  alasanPembatalan: string | null;
  SlotJadwal: SlotRow; SuratPermohonan: SuratRow | SuratRow[] | null; Persetujuan: PersetujuanRow | PersetujuanRow[] | null;
};
type NotifikasiRow = { idNotifikasi: number; nomorPengajuan: string; pesan: string; waktuKirim: string | null; statusBaca: boolean };

export const FAKULTAS_UNIVERSITAS = 'Universitas';

const ROLE: Record<PenggunaRow['role'], Role> = { Peminjam: 'peminjam', AdminGedungFakultas: 'admin_gedung', AdminPusatPimpinan: 'pimpinan' };
const STATUS: Record<PeminjamanRow['status'], BookingStatus> = {
  'Menunggu Persetujuan': 'menunggu',
  Disetujui: 'disetujui',
  Ditolak: 'ditolak',
  Dibatalkan: 'dibatalkan',
};

const ts = (s: string | null | undefined) => (s ? new Date(`${s.replace(' ', 'T').slice(0, 19)}+07:00`).getTime() : undefined);
const minutes = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const one = <T,>(x: T | T[] | null): T | null => (Array.isArray(x) ? (x[0] ?? null) : x);
const fileName = (path: string) => path.split('/').pop()!.replace(/^\d{10,}-/, '');

export function splitPesan(pesan: string) {
  const i = pesan.indexOf('\n');
  return i < 0 ? { title: pesan, body: '' } : { title: pesan.slice(0, i), body: pesan.slice(i + 1) };
}

function must<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw new Error(friendly(res.error));
  return res.data as T;
}

async function allRows<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const size = 1000;
  const out: T[] = [];
  for (let from = 0; ; from += size) {
    const page = must(await query(from, from + size - 1));
    out.push(...page);
    if (page.length < size) return out;
  }
}

export async function fetchAll(): Promise<DB> {
  const c = sb();
  const since = new Date();
  since.setMonth(since.getMonth() - 6);
  const sinceISO = since.toISOString().slice(0, 10);

  const [pengguna, peminjam, mahasiswa, dosen, adminGedung, adminPusat, gedung, ruangan, fasilitas, foto, peminjaman, notifikasi] = await Promise.all([
    allRows<PenggunaRow>((a, b) => c.from('Pengguna').select('idPengguna,nama,email,role').eq('statusAkun', 'Aktif').order('idPengguna').range(a, b)),
    allRows<PeminjamRow>((a, b) => c.from('Peminjam').select('*').order('idPengguna').range(a, b)),
    allRows<MahasiswaRow>((a, b) => c.from('Mahasiswa').select('*').order('idPengguna').range(a, b)),
    allRows<DosenRow>((a, b) => c.from('DosenPegawai').select('*').order('idPengguna').range(a, b)),
    c.from('AdminGedungFakultas').select('*').then(must) as Promise<AdminGedungRow[]>,
    c.from('AdminPusatPimpinan').select('*').then(must) as Promise<AdminPusatRow[]>,
    c.from('Gedung').select('*').order('idGedung').then(must) as Promise<GedungRow[]>,
    c.from('Ruangan').select('*').order('namaRuangan').then(must) as Promise<RuanganRow[]>,
    allRows<FasilitasRow>((a, b) => c.from('Fasilitas').select('idFasilitas,idRuangan,namaFasilitas').order('idFasilitas').range(a, b)),
    allRows<FotoRow>((a, b) => c.from('FotoRuangan').select('idFoto,idRuangan,fileFoto').order('idFoto').range(a, b)),
    allRows<PeminjamanRow>((a, b) =>
      c
        .from('Peminjaman')
        .select(
          'nomorPengajuan,idPengguna,idSlot,namaKegiatan,tingkatKegiatan,jumlahPeserta,status,tanggalPengajuan,alasanPembatalan,' +
            'SlotJadwal!inner(idSlot,idRuangan,tanggal,jamMulai,jamSelesai,statusSlot),SuratPermohonan(namaFile,ukuranFile),' +
            'Persetujuan(idPengguna,keputusan,catatan,alasanPenolakan,tanggalKeputusan)',
        )
        .gte('SlotJadwal.tanggal', sinceISO)
        .order('nomorPengajuan')
        .range(a, b) as unknown as PromiseLike<{ data: PeminjamanRow[] | null; error: unknown }>,
    ),
    c.from('Notifikasi').select('idNotifikasi,nomorPengajuan,pesan,waktuKirim,statusBaca').order('idNotifikasi', { ascending: false }).limit(150).then(must) as Promise<NotifikasiRow[]>,
  ]);

  const uid = (id: number) => String(id);
  const pem = new Map(peminjam.map((p) => [p.idPengguna, p]));
  const mhs = new Map(mahasiswa.map((p) => [p.idPengguna, p]));
  const dsn = new Map(dosen.map((p) => [p.idPengguna, p]));
  const ag = new Map(adminGedung.map((p) => [p.idPengguna, p]));
  const ap = new Map(adminPusat.map((p) => [p.idPengguna, p]));
  const fakultasOf = new Map(gedung.map((g) => [g.idGedung, g.fakultas]));

  const users: User[] = pengguna.map((p) => {
    const base = { id: uid(p.idPengguna), name: p.nama, email: p.email, password: '', role: ROLE[p.role] };
    if (p.role === 'AdminGedungFakultas') {
      const fak = fakultasOf.get(ag.get(p.idPengguna)?.idGedung ?? '') ?? '';
      return { ...base, unit: fak, idNumber: '', buildingIds: gedung.filter((g) => g.fakultas === fak).map((g) => g.idGedung) };
    }
    if (p.role === 'AdminPusatPimpinan') return { ...base, unit: ap.get(p.idPengguna)?.jabatanPimpinan ?? 'Admin Pusat/Pimpinan', idNumber: '' };
    const pm = pem.get(p.idPengguna);
    const m = mhs.get(p.idPengguna);
    const d = dsn.get(p.idPengguna);
    const kind: User['kind'] = m ? (m.organisasi && m.organisasi === p.nama ? 'org' : 'mhs') : d?.jabatan === 'Unit kerja' ? 'unit' : 'dosen';
    return {
      ...base,
      kind,
      unit: m?.programStudi ?? d?.unitKerja ?? '',
      idNumber: kind === 'mhs' ? (pm?.nomorInduk ?? '') : kind === 'dosen' ? (pm?.nomorInduk ?? '') : '',
      org: m?.organisasi ?? undefined,
      phone: pm?.noTelepon || undefined,
      notifyEmail: (pm?.kanalNotifikasi ?? 'Email') === 'Email',
      notifyWa: pm?.kanalNotifikasi === 'WhatsApp',
    };
  });
  const userById = new Map(users.map((u) => [u.id, u]));

  const buildings: Building[] = gedung.map((g) => ({ id: g.idGedung, code: g.idGedung, name: g.namaGedung, group: g.fakultas }));
  const facs = new Map<string, string[]>();
  for (const f of fasilitas) if (f.idRuangan) facs.set(f.idRuangan, [...(facs.get(f.idRuangan) ?? []), f.namaFasilitas]);
  const photos = new Map<string, string[]>();
  for (const f of foto) photos.set(f.idRuangan, [...(photos.get(f.idRuangan) ?? []), f.fileFoto]);
  const rooms: Room[] = ruangan.map((r) => ({
    id: r.idRuangan,
    name: r.namaRuangan,
    buildingId: r.idGedung,
    floor: r.lantai,
    capacity: r.kapasitas,
    facilities: facs.get(r.idRuangan) ?? [],
    status: r.statusRuangan === 'Aktif' ? 'aktif' : 'perbaikan',
    photos: photos.get(r.idRuangan) ?? [],
    univ: fakultasOf.get(r.idGedung) === FAKULTAS_UNIVERSITAS,
  }));

  const email = (await c.auth.getSession()).data.session?.user.email?.toLowerCase() ?? '';
  const me = users.find((u) => u.email === email)?.id ?? '';
  const notifications: Notification[] = notifikasi.map((n) => ({
    id: String(n.idNotifikasi),
    userId: me,
    ...splitPesan(n.pesan),
    bookingId: n.nomorPengajuan,
    createdAt: ts(n.waktuKirim) ?? 0,
    read: n.statusBaca,
  }));
  const cancelledAt = new Map<string, number>();
  for (const n of notifications) if (n.title === 'Peminjaman dibatalkan' && n.bookingId) cancelledAt.set(n.bookingId, n.createdAt);

  const bookings: Booking[] = peminjaman.map((p) => {
    const s = p.SlotJadwal;
    const surat = one(p.SuratPermohonan);
    const keputusan = one(p.Persetujuan);
    const owner = userById.get(uid(p.idPengguna));
    return {
      id: p.nomorPengajuan,
      roomId: s.idRuangan,
      userId: uid(p.idPengguna),
      title: p.namaKegiatan,
      org: owner?.org ?? owner?.name ?? '',
      level: p.tingkatKegiatan === 'Universitas' ? 'universitas' : 'gedung',
      date: s.tanggal,
      start: minutes(s.jamMulai),
      end: minutes(s.jamSelesai),
      participants: p.jumlahPeserta,
      letter: surat
        ? { name: fileName(surat.namaFile), size: surat.ukuranFile, uri: surat.namaFile.startsWith('contoh/') ? null : `sb:${surat.namaFile}` }
        : { name: 'Surat_Permohonan.pdf', size: 0, uri: null },
      status: STATUS[p.status],
      createdAt: ts(p.tanggalPengajuan)!,
      reviewedAt: ts(keputusan?.tanggalKeputusan),
      reviewerId: keputusan ? uid(keputusan.idPengguna) : undefined,
      rejectReason: keputusan?.alasanPenolakan ?? undefined,
      reviewNote: keputusan?.catatan ?? undefined,
      cancelReason: p.alasanPembatalan ?? undefined,
      cancelledAt: p.status === 'Dibatalkan' ? cancelledAt.get(p.nomorPengajuan) : undefined,
    };
  });

  return { version: DB_VERSION, users, buildings, rooms, classes: [], bookings, notifications, seq: 0 };
}

const safeName = (n: string) => n.replace(/[^\w.-]+/g, '_');

export async function uploadLetter(uri: string, name: string) {
  const session = (await sb().auth.getSession()).data.session;
  if (!session) throw new Error('Sesi berakhir. Silakan masuk lagi.');
  const path = `${session.user.id}/${Date.now()}-${safeName(name)}`;
  const body = await readLocalFile(uri);
  const { error } = await sb().storage.from('letters').upload(path, body, { contentType: 'application/pdf' });
  if (error) throw new Error(friendly(error));
  return path;
}

export async function uploadPhoto(roomId: string, uri: string) {
  if (/^(https?:\/\/|sample:)/.test(uri)) return uri;
  const path = `${safeName(roomId)}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`;
  const body = await readLocalFile(uri);
  const { error } = await sb().storage.from('room-photos').upload(path, body, { contentType: 'image/jpeg' });
  if (error) throw new Error(friendly(error));
  return sb().storage.from('room-photos').getPublicUrl(path).data.publicUrl;
}

export async function removePhotos(urls: string[]) {
  const marker = '/room-photos/';
  const paths = urls.filter((u) => u.includes(marker)).map((u) => decodeURIComponent(u.slice(u.indexOf(marker) + marker.length).split('?')[0]));
  if (paths.length) await sb().storage.from('room-photos').remove(paths);
}

export async function signedLetterUrl(path: string) {
  const { data, error } = await sb().storage.from('letters').createSignedUrl(path, 600);
  if (error || !data) throw new Error(friendly(error ?? 'Surat tidak ditemukan.'));
  return data.signedUrl;
}
