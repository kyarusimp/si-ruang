// Data aplikasi, online (Supabase) atau offline (data contoh)
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { friendly, REMOTE, supabase } from '@/lib/supabase';
import { dateTiny, dayMonth, range, toISO, todayISO } from '@/lib/time';
import { canCancel, conflictWith, isActive, isOverdue, reviewersFor, roomById, userById } from './logic';
import { fetchAll, removePhotos, uploadLetter, uploadPhoto } from './remote';
import { createSeed, DB_VERSION, UNITS } from './seed';
import type { Booking, DB, Letter, Level, Notification, Room, User } from './types';

const DB_KEY = 'siruang.db';
const SESSION_KEY = 'siruang.session';
const CAMPUS_EMAIL = /^[^\s@]+@(student\.)?telkomuniversity\.ac\.id$/i;
const ADMIN_EMAIL = /^[^\s@]+@admin(gedung|pusat)\.telkomuniversity\.ac\.id$/i;

export type BookingInput = {
  roomId: string;
  title: string;
  org: string;
  level: Level;
  date: string;
  start: number;
  end: number;
  participants: number;
  letter: Letter;
  note?: string;
};

export type RegisterInput = { name: string; email: string; password: string; idNumber: string; unit: string };

export type Result<T = undefined> = { ok: true; value: T } | { ok: false; error: string };

type Store = {
  ready: boolean;
  online: boolean;
  db: DB;
  me: User | null;
  login: (email: string, password: string) => Promise<Result<User>>;
  register: (input: RegisterInput) => Promise<Result<'masuk' | 'cek-email'>>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  submitBooking: (input: BookingInput) => Promise<Result<Booking>>;
  cancelBooking: (id: string, reason: string) => Promise<Result>;
  decide: (id: string, decision: 'disetujui' | 'ditolak', text?: string) => Promise<Result>;
  setPhone: (phone: string) => Promise<Result>;
  setNotifyPrefs: (prefs: { email: boolean; wa: boolean }) => Promise<Result>;
  resetPassword: (email: string) => Promise<Result>;
  saveRoom: (room: Omit<Room, 'id'> & { id?: string }) => Promise<Result<Room>>;
  deleteRoom: (id: string) => Promise<Result>;
  markAllRead: () => void;
  recordRekap: (periode: string, format: 'PDF' | 'Excel', rows: { buildingId: string; total: number; use: number }[]) => void;
  resetDemo: () => void;
  setAdminUnit: (unitId: string) => Promise<Result>;
};

const Ctx = createContext<Store | null>(null);

const EMPTY: DB = { version: DB_VERSION, users: [], buildings: [], rooms: [], classes: [], bookings: [], notifications: [], seq: 0 };

const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: typeof e === 'string' ? e : friendly(e) });

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function validateRegister(input: RegisterInput): string | null {
  if (input.name.trim().length < 3) return 'Nama lengkap minimal 3 huruf.';
  if (ADMIN_EMAIL.test(input.email.trim())) return 'Akun admin tidak bisa didaftarkan sendiri. Hubungi Admin Pusat.';
  if (!CAMPUS_EMAIL.test(input.email.trim())) return 'Gunakan email kampus @telkomuniversity.ac.id atau @student.telkomuniversity.ac.id.';
  if (!/^\d{6,15}$/.test(input.idNumber.trim())) return 'NIM/NIP berisi 6–15 angka.';
  if (input.password.length < 8) return 'Password minimal 8 karakter.';
  return null;
}

function validateBooking(db: DB, input: BookingInput): string | null {
  const room = roomById(db, input.roomId);
  if (!room || room.status !== 'aktif') return 'Ruangan sedang tidak bisa dipinjam.';
  if (!input.title.trim()) return 'Nama kegiatan wajib diisi.';
  if (input.end <= input.start) return 'Jam selesai harus setelah jam mulai.';
  if (input.date < todayISO()) return 'Tanggal sudah lewat.';
  if (input.participants < 1) return 'Isi jumlah peserta.';
  if (input.participants > room.capacity) return `Peserta melebihi kapasitas ${room.capacity} orang.`;
  if (conflictWith(db, input.roomId, input.date, input.start, input.end)) return 'CONFLICT';
  return null;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(() => (REMOTE ? EMPTY : createSeed()));
  const [meId, setMeId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const dbRef = useRef(db);

  const commit = useCallback((next: DB) => {
    dbRef.current = next;
    setDb(next);
  }, []);

  const load = useCallback(
    async (who: string) => {
      await supabase?.rpc('periksaBatasWaktu').then(() => {}, () => {});
      const next = await fetchAll();
      commit(next);
      setMeId(next.users.find((u) => u.email === who.toLowerCase() || u.id === who)?.id ?? null);
    },
    [commit],
  );

  useEffect(() => {
    if (!REMOTE || !supabase) return;
    let alive = true;
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (data.session?.user.email) await load(data.session.user.email).catch(() => {});
      })
      .finally(() => alive && setReady(true));
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        commit(EMPTY);
        setMeId(null);
      }
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [load, commit]);

  useEffect(() => {
    const client = supabase;
    if (!REMOTE || !client || !meId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const reload = () => {
      clearTimeout(timer);
      timer = setTimeout(() => load(meId).catch(() => {}), 400);
    };
    const channel = client
      .channel(`siruang-${meId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'Peminjaman' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'Persetujuan' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'Ruangan' }, reload)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'Notifikasi' }, reload)
      .subscribe();
    return () => {
      clearTimeout(timer);
      client.removeChannel(channel);
    };
  }, [meId, load]);

  useEffect(() => {
    if (REMOTE) return;
    (async () => {
      try {
        const [raw, session] = await Promise.all([AsyncStorage.getItem(DB_KEY), AsyncStorage.getItem(SESSION_KEY)]);
        if (raw) {
          const parsed = JSON.parse(raw) as DB;
          if (parsed.version === DB_VERSION) commit(parsed);
        }
        if (session) setMeId(session);
      } catch {
      } finally {
        setReady(true);
      }
    })();
  }, [commit]);

  useEffect(() => {
    if (REMOTE || !ready) return;
    AsyncStorage.setItem(DB_KEY, JSON.stringify(db)).catch(() => {});
  }, [db, ready]);

  useEffect(() => {
    if (REMOTE || !ready) return;
    if (meId) AsyncStorage.setItem(SESSION_KEY, meId).catch(() => {});
    else AsyncStorage.removeItem(SESSION_KEY).catch(() => {});
  }, [meId, ready]);

  const me = useMemo(() => db.users.find((u) => u.id === meId) ?? null, [db.users, meId]);

  const notify = (list: Notification[], userIds: string[], title: string, body: string, bookingId?: string) => {
    const now = Date.now();
    return [...userIds.map((userId) => ({ id: uid('n'), userId, title, body, bookingId, createdAt: now, read: false })), ...list];
  };

  // UC-14 pengingat (mode offline)
  useEffect(() => {
    if (REMOTE || !ready || !me || me.role === 'peminjam') return;
    const cur = dbRef.current;
    const today = todayISO();
    let list = cur.notifications;
    for (const b of cur.bookings) {
      if (!isOverdue(b) || b.date < today) continue;
      const to = reviewersFor(cur, b)
        .map((u) => u.id)
        .filter((id) => !list.some((n) => n.userId === id && n.bookingId === b.id && n.title.startsWith('Pengingat:')));
      if (!to.length) continue;
      const place = roomById(cur, b.roomId)?.name ?? '-';
      list = notify(list, to, 'Pengingat: belum diproses', `${b.title} (${place}) menunggu sejak ${dayMonth(toISO(new Date(b.createdAt)))}.`, b.id);
    }
    if (list !== cur.notifications) commit({ ...cur, notifications: list });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, me?.id]);

  const rpc = async (fn: string, args: Record<string, unknown>): Promise<Result> => {
    try {
      const { error } = await supabase!.rpc(fn, args);
      if (error) return fail(error);
      if (meId) await load(meId);
      return ok(undefined);
    } catch (e) {
      return fail(e);
    }
  };

  const store: Store = {
    ready,
    online: REMOTE,
    db,
    me,

    // UC-01 login
    async login(email, password) {
      if (REMOTE) {
        try {
          const mail = email.trim().toLowerCase();
          const { error: invalid } = await supabase!.rpc('verifikasiAkun', { p_email: mail, p_password: password });
          if (invalid) return fail(invalid);
          const { error } = await supabase!.auth.signInWithPassword({ email: mail, password });
          if (error) return fail(error);
          await supabase!.rpc('periksaBatasWaktu').then(() => {}, () => {});
          const next = await fetchAll();
          commit(next);
          const user = next.users.find((u) => u.email === mail);
          if (!user) return fail('Profil akun tidak ditemukan. Hubungi Admin Pusat.');
          setMeId(user.id);
          return ok(user);
        } catch (e) {
          return fail(e);
        }
      }
      const u = dbRef.current.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
      if (!u || u.password !== password) return fail('Email atau password salah');
      setMeId(u.id);
      return ok(u);
    },

    // daftar akun peminjam
    async register(input) {
      const invalid = validateRegister(input);
      if (invalid) return fail(invalid);
      const email = input.email.trim().toLowerCase();
      const unit = input.unit.trim() || (email.includes('@student.') ? 'Mahasiswa' : 'Dosen/Staf');
      if (REMOTE) {
        try {
          const { error: invalid } = await supabase!.rpc('validasiDataPendaftaran', { p_email: email, p_nomor_induk: input.idNumber.trim() });
          if (invalid) return fail(invalid);
          const { data, error } = await supabase!.auth.signUp({
            email,
            password: input.password,
            options: { data: { name: input.name.trim(), unit, id_number: input.idNumber.trim(), kind: email.includes('@student.') ? 'mhs' : 'dosen' } },
          });
          if (error) return fail(error);
          if (!data.session) return ok('cek-email');
          const { error: invalid2 } = await supabase!.rpc('verifikasiAkun', { p_email: email, p_password: input.password });
          if (invalid2) return fail(invalid2);
          await load(email);
          return ok('masuk');
        } catch (e) {
          return fail(e);
        }
      }
      const cur = dbRef.current;
      if (cur.users.some((u) => u.email.toLowerCase() === email)) return fail('Email ini sudah terdaftar. Silakan masuk.');
      const user: User = {
        id: uid('u'), name: input.name.trim(), email, password: input.password, role: 'peminjam', unit,
        idNumber: input.idNumber.trim(), kind: email.includes('@student.') ? 'mhs' : 'dosen',
      };
      commit({ ...cur, users: [...cur.users, user] });
      setMeId(user.id);
      return ok('masuk');
    },

    async logout() {
      if (REMOTE) {
        await supabase!.auth.signOut().catch(() => {});
        commit(EMPTY);
      }
      setMeId(null);
    },

    async refresh() {
      if (REMOTE && meId) await load(meId).catch(() => {});
    },

    // UC-04 kirim pengajuan
    async submitBooking(input) {
      const cur = dbRef.current;
      if (!me) return fail('Sesi berakhir. Silakan masuk lagi.');
      const invalid = validateBooking(cur, input);
      if (invalid) return fail(invalid);

      if (REMOTE) {
        try {
          const path = await uploadLetter(input.letter.uri!, input.letter.name);
          const univ = roomById(cur, input.roomId)?.univ || input.level === 'universitas';
          const { data, error } = await supabase!.rpc('simpanPengajuan', {
            p_ruangan: input.roomId, p_kegiatan: input.title, p_tingkat: univ ? 'Universitas' : 'Fakultas', p_tanggal: input.date,
            p_mulai: input.start, p_selesai: input.end, p_peserta: input.participants,
            p_file: path, p_ukuran: Math.max(1, input.letter.size),
          });
          if (error) return fail(/CONFLICT/.test(error.message) ? 'CONFLICT' : error);
          const next = await fetchAll();
          commit(next);
          const created = next.bookings.find((b) => b.id === (data as string));
          return created ? ok(created) : fail('Pengajuan terkirim, tapi gagal dimuat ulang. Tarik untuk menyegarkan.');
        } catch (e) {
          return fail(e);
        }
      }

      const room = roomById(cur, input.roomId)!;
      const now = new Date();
      const seq = cur.seq + 1;
      const id = `SR-${todayISO().slice(2).replace(/-/g, '')}-${String(seq).padStart(4, '0')}`;
      const booking: Booking = {
        ...input,
        level: room.univ ? 'universitas' : input.level,
        title: input.title.trim(),
        org: input.org.trim() || me.name,
        id,
        userId: me.id,
        status: 'menunggu',
        createdAt: now.getTime(),
      };
      commit({
        ...cur,
        seq,
        bookings: [...cur.bookings, booking],
        notifications: notify(
          cur.notifications,
          reviewersFor(cur, booking).map((u) => u.id),
          'Pengajuan baru',
          `${me.name} mengajukan ${room.name} untuk ${booking.title}, ${dateTiny(booking.date)} ${range(booking.start, booking.end)}.`,
          booking.id,
        ),
      });
      return ok(booking);
    },

    // UC-07 batalkan peminjaman
    async cancelBooking(id, reason) {
      const why = reason.trim();
      if (!why) return fail('Alasan pembatalan wajib diisi.');
      if (REMOTE) return rpc('batalkanPeminjaman', { p_nomor: id, p_alasan: why });
      const cur = dbRef.current;
      const b = cur.bookings.find((x) => x.id === id);
      if (!b || !canCancel(b)) return fail('Peminjaman tidak dapat dibatalkan karena sudah melewati batas waktu pembatalan.');
      const room = roomById(cur, b.roomId);
      const withOwner = notify(cur.notifications, [b.userId], 'Peminjaman dibatalkan', `${b.title} · ${room?.name}. Alasan: ${why}`, b.id);
      commit({
        ...cur,
        bookings: cur.bookings.map((x) => (x.id === id ? { ...x, status: 'dibatalkan', cancelledAt: Date.now(), cancelReason: why } : x)),
        notifications: notify(
          withOwner,
          reviewersFor(cur, b).map((u) => u.id),
          'Peminjaman dibatalkan',
          `${userById(cur, b.userId)?.name ?? 'Peminjam'} membatalkan ${b.title}. Alasan: ${why} Slotnya kembali tersedia.`,
          b.id,
        ),
      });
      return ok(undefined);
    },

    // UC-08 / UC-09 setujui atau tolak
    async decide(id, decision, text) {
      const reason = decision === 'ditolak' ? text?.trim() : undefined;
      const note = decision === 'disetujui' ? text?.trim() || undefined : undefined;
      if (decision === 'ditolak' && !reason) return fail('Alasan penolakan wajib diisi.');
      if (REMOTE) return rpc('simpanKeputusan', { p_nomor: id, p_keputusan: decision === 'disetujui' ? 'Disetujui' : 'Ditolak', p_alasan: reason ?? null, p_catatan: note ?? null });
      const cur = dbRef.current;
      const b = cur.bookings.find((x) => x.id === id);
      if (!me || !b || b.status !== 'menunggu') return fail('Pengajuan ini sudah diproses.');
      const room = roomById(cur, b.roomId);
      commit({
        ...cur,
        bookings: cur.bookings.map((x) =>
          x.id === id ? { ...x, status: decision, reviewedAt: Date.now(), reviewerId: me.id, rejectReason: reason, reviewNote: note } : x,
        ),
        notifications: notify(
          cur.notifications,
          [b.userId],
          decision === 'disetujui' ? 'Pengajuan disetujui' : 'Pengajuan ditolak',
          decision === 'disetujui'
            ? `${b.title} di ${room?.name}, ${dateTiny(b.date)} ${range(b.start, b.end)} sudah disetujui.`
            : `${b.title} di ${room?.name} ditolak. Alasan: ${reason}`,
          b.id,
        ),
      });
      return ok(undefined);
    },

    // UC-11 simpan data ruangan
    async saveRoom(input) {
      const cur = dbRef.current;
      if (!input.name.trim()) return fail('Nama ruangan wajib diisi.');
      if (!(input.capacity > 0)) return fail('Kapasitas harus lebih dari 0.');
      if (cur.rooms.some((r) => r.id !== input.id && r.name.trim().toLowerCase() === input.name.trim().toLowerCase())) {
        return fail('Nama ruangan sudah dipakai.');
      }
      const room: Room = { ...input, name: input.name.trim(), id: input.id ?? uid('r') };

      if (REMOTE) {
        try {
          const photos = await Promise.all(room.photos.map((p) => uploadPhoto(input.id ?? room.name, p)));
          const { data, error } = await supabase!.rpc('simpanDataRuangan', {
            p_id: input.id ?? null, p_nama: room.name, p_gedung: room.buildingId,
            p_lantai: room.floor, p_kapasitas: room.capacity, p_status: room.status === 'aktif' ? 'Aktif' : 'Tidak Aktif',
            p_fasilitas: room.facilities, p_foto: photos,
          });
          if (error) return fail(error);
          if (meId) await load(meId);
          return ok({ ...room, id: (data as string) ?? room.id, photos });
        } catch (e) {
          return fail(e);
        }
      }

      const exists = cur.rooms.some((r) => r.id === room.id);
      commit({ ...cur, rooms: exists ? cur.rooms.map((r) => (r.id === room.id ? room : r)) : [...cur.rooms, room] });
      return ok(room);
    },

    // UC-11 hapus ruangan
    async deleteRoom(id) {
      if (REMOTE) {
        const photos = roomById(dbRef.current, id)?.photos ?? [];
        const r = await rpc('hapusRuangan', { p_id: id });
        if (r.ok) await removePhotos(photos).catch(() => {});
        return r;
      }
      const cur = dbRef.current;
      const today = todayISO();
      if (cur.bookings.some((b) => b.roomId === id && isActive(b) && b.date >= today)) {
        return fail('Masih ada pengajuan aktif di ruangan ini. Jadikan Tidak Aktif saja.');
      }
      commit({ ...cur, rooms: cur.rooms.filter((r) => r.id !== id), classes: cur.classes.filter((c) => c.roomId !== id) });
      return ok(undefined);
    },

    async setPhone(phone) {
      const clean = phone.replace(/[\s-]/g, '');
      if (clean && !/^(\+62|62|0)8\d{7,12}$/.test(clean)) return fail('Nomor tidak valid.');
      if (!me) return fail('Sesi berakhir. Silakan masuk lagi.');
      if (REMOTE) return rpc('simpanNomorTelepon', { p_nomor: clean || null });
      const cur = dbRef.current;
      commit({ ...cur, users: cur.users.map((u) => (u.id === me.id ? { ...u, phone: clean || undefined } : u)) });
      return ok(undefined);
    },

    async setNotifyPrefs({ email, wa }) {
      if (!me) return fail('Sesi berakhir. Silakan masuk lagi.');
      if (wa && !me.phone) return fail('Isi nomor WhatsApp dulu.');
      void email;
      if (REMOTE) return rpc('simpanKanalNotifikasi', { p_kanal: wa ? 'WhatsApp' : 'Email' });
      const cur = dbRef.current;
      commit({ ...cur, users: cur.users.map((u) => (u.id === me.id ? { ...u, notifyEmail: !wa, notifyWa: wa } : u)) });
      return ok(undefined);
    },

    async resetPassword(email) {
      const e = email.trim().toLowerCase();
      if (!CAMPUS_EMAIL.test(e)) return fail('Gunakan email kampus.');
      if (REMOTE) {
        const { error } = await supabase!.auth.resetPasswordForEmail(e);
        return error ? fail(error) : ok(undefined);
      }
      if (!dbRef.current.users.some((u) => u.email.toLowerCase() === e)) return fail('Email tidak terdaftar.');
      return ok(undefined);
    },

    markAllRead() {
      const cur = dbRef.current;
      if (!me) return;
      commit({ ...cur, notifications: cur.notifications.map((n) => (n.userId === me.id ? { ...n, read: true } : n)) });
      if (REMOTE) supabase!.rpc('tandaiNotifikasiDibaca').then(() => {}, () => {});
    },

    // UC-12 catat rekap yang diunduh
    recordRekap(periode, format, rows) {
      if (!REMOTE || me?.role !== 'pimpinan') return;
      const baris = rows.map((r) => ({ idGedung: r.buildingId, total: r.total, pemakaian: r.use }));
      supabase!.rpc('unduhRekap', { p_periode: periode, p_format: format, p_baris: baris }).then(() => {}, () => {});
    },

    resetDemo() {
      if (REMOTE) return;
      commit(createSeed());
    },

    async setAdminUnit(unitId) {
      if (!me || me.role !== 'admin_gedung') return fail('Hanya untuk Admin Gedung/Fakultas.');
      if (REMOTE) return fail('Unit diatur oleh Admin Pusat.');
      const unit = UNITS.find((x) => x.id === unitId);
      if (!unit) return fail('Unit tidak dikenal.');
      const cur = dbRef.current;
      const buildingIds = unit.codes.map((c) => c.toLowerCase());
      commit({ ...cur, users: cur.users.map((u) => (u.id === me.id ? { ...u, name: `Admin ${unit.name}`, unit: unit.name, buildingIds } : u)) });
      return ok(undefined);
    },
  };

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore harus dipakai di dalam StoreProvider');
  return s;
}

export function useMe() {
  const { me } = useStore();
  return me!;
}
