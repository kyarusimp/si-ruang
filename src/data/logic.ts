// Logika peminjaman: cek bentrok, rekomendasi, persetujuan, rekap
import { CLOSE, OPEN, addDays, monthKey, nowMinutes, overlaps, toISO, todayISO, weekday } from '@/lib/time';
import type { Booking, DB, Room, Slot, User } from './types';

export const REVIEW_DEADLINE_DAYS = 2;
export const MAX_LETTER_BYTES = 2 * 1024 * 1024;

export const isActive = (b: Booking) => b.status === 'menunggu' || b.status === 'disetujui';

export function roomById(db: DB, id: string) {
  return db.rooms.find((r) => r.id === id);
}

export function buildingOf(db: DB, room: Room | undefined) {
  return db.buildings.find((b) => b.id === room?.buildingId);
}

export function userById(db: DB, id: string | undefined) {
  return db.users.find((u) => u.id === id);
}

export function occupied(db: DB, roomId: string, date: string, ignoreBookingId?: string): Exclude<Slot, { kind: 'kosong' }>[] {
  const wd = weekday(date);
  const items: Exclude<Slot, { kind: 'kosong' }>[] = [
    ...db.classes
      .filter((c) => c.roomId === roomId && c.weekday === wd)
      .map((c) => ({ kind: 'kuliah' as const, start: c.start, end: c.end, title: c.title, org: c.org })),
    ...db.bookings
      .filter((b) => b.roomId === roomId && b.date === date && isActive(b) && b.id !== ignoreBookingId)
      .map((b) => ({ kind: 'booking' as const, start: b.start, end: b.end, booking: b })),
  ];
  return items.sort((a, b) => a.start - b.start);
}

export function timeline(db: DB, roomId: string, date: string): Slot[] {
  const busy = occupied(db, roomId, date);
  const out: Slot[] = [];
  let cursor = OPEN;
  for (const b of busy) {
    if (b.start > cursor) out.push({ kind: 'kosong', start: cursor, end: b.start });
    out.push(b);
    cursor = Math.max(cursor, b.end);
  }
  if (cursor < CLOSE) out.push({ kind: 'kosong', start: cursor, end: CLOSE });
  return out;
}

export function isFree(db: DB, roomId: string, date: string, start: number, end: number, ignoreBookingId?: string) {
  return !occupied(db, roomId, date, ignoreBookingId).some((o) => overlaps(o.start, o.end, start, end));
}

// cek bentrok jadwal
export function conflictWith(db: DB, roomId: string, date: string, start: number, end: number) {
  return occupied(db, roomId, date).find((o) => overlaps(o.start, o.end, start, end));
}

// UC-05 rekomendasi ruangan, maks 3
export function cariRuanganAlternatif(db: DB, roomId: string, date: string, start: number, end: number, participants: number) {
  const base = roomById(db, roomId);
  return db.rooms
    .filter((r) => r.id !== roomId && r.status === 'aktif' && r.capacity >= Math.max(1, participants))
    .filter((r) => !!r.univ === !!base?.univ)
    .filter((r) => isFree(db, r.id, date, start, end))
    .sort((a, b) => {
      const sameA = a.buildingId === base?.buildingId ? 0 : 1;
      const sameB = b.buildingId === base?.buildingId ? 0 : 1;
      if (sameA !== sameB) return sameA - sameB;
      const target = base?.capacity ?? participants;
      return Math.abs(a.capacity - target) - Math.abs(b.capacity - target);
    })
    .slice(0, 3);
}

export function freeNow(db: DB, at = Date.now()) {
  const date = todayISO(at);
  const now = nowMinutes(at);
  if (now < OPEN || now >= CLOSE) return [];
  const core = (r: Room) => (/^(KU|TULT)/.test(r.name) ? 0 : 1);
  return db.rooms
    .filter((r) => r.status === 'aktif' && !r.univ)
    .map((r) => {
      const busy = occupied(db, r.id, date);
      if (busy.some((b) => b.start <= now && b.end > now)) return null;
      const next = busy.find((b) => b.start > now);
      return { room: r, until: next ? next.start : CLOSE };
    })
    .filter((x): x is { room: Room; until: number } => !!x)
    .sort((a, b) => core(a.room) - core(b.room));
}

export function reviewQueue(db: DB, user: User) {
  if (user.role === 'pimpinan') return db.bookings.filter((b) => b.level === 'universitas');
  if (user.role === 'admin_gedung') {
    const ids = user.buildingIds ?? [];
    return db.bookings.filter((b) => b.level === 'gedung' && ids.includes(roomById(db, b.roomId)?.buildingId ?? ''));
  }
  return [];
}

// lewat batas 2 hari (UC-14)
export function isOverdue(b: Booking, now = Date.now()) {
  return b.status === 'menunggu' && toISO(new Date(b.createdAt)) <= addDays(todayISO(now), -REVIEW_DEADLINE_DAYS);
}

// admin yang memproses pengajuan
export function reviewersFor(db: DB, b: Pick<Booking, 'level' | 'roomId'>) {
  if (b.level === 'universitas' || roomById(db, b.roomId)?.univ) return db.users.filter((u) => u.role === 'pimpinan');
  const bid = roomById(db, b.roomId)?.buildingId ?? '';
  return db.users.filter((u) => u.role === 'admin_gedung' && (u.buildingIds ?? []).includes(bid));
}

// UC-07 masih bisa dibatalkan atau tidak
export function canCancel(b: Booking, now = Date.now()) {
  if (!isActive(b)) return false;
  const today = todayISO(now);
  if (b.date > today) return true;
  return b.date === today && b.start > nowMinutes(now);
}

export function monthBookings(db: DB, ym: string, today = todayISO()) {
  const current = ym === monthKey(today);
  return db.bookings.filter((b) => monthKey(b.date) === ym && (!current || b.date <= today));
}

export function usagePct(bookings: Booking[], rooms: number, days: number) {
  const minutes = bookings.filter((b) => b.status === 'disetujui').reduce((n, b) => n + (b.end - b.start), 0);
  const cap = rooms * days * (CLOSE - OPEN);
  return cap ? Math.round((minutes / cap) * 100) : 0;
}

// UC-12 hitung rekap
export function rekap(db: DB, ym: string, buildingId: string | 'all', today = todayISO()) {
  const current = ym === monthKey(today);
  const [y, m] = ym.split('-').map(Number);
  const days = current ? Number(today.slice(8, 10)) : new Date(y, m, 0).getDate();
  const bOf = (b: Booking) => roomById(db, b.roomId)?.buildingId;

  const inPeriod = monthBookings(db, ym, today);
  const inScope = buildingId === 'all' ? inPeriod : inPeriod.filter((b) => bOf(b) === buildingId);
  const approved = inScope.filter((b) => b.status === 'disetujui');
  const decided = inScope.filter((b) => b.status === 'disetujui' || b.status === 'ditolak');
  const scopeRooms = db.rooms.filter((r) => r.status === 'aktif' && (buildingId === 'all' || r.buildingId === buildingId));

  const byBuilding = db.buildings
    .map((bd) => ({ building: bd, count: inPeriod.filter((b) => bOf(b) === bd.id).length }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);

  const rooms = scopeRooms
    .map((room) => {
      const mine = inPeriod.filter((b) => b.roomId === room.id);
      const ok = mine.filter((b) => b.status === 'disetujui');
      return { room, count: ok.length, minutes: ok.reduce((n, b) => n + (b.end - b.start), 0), utilization: usagePct(mine, 1, days) / 100 };
    })
    .sort((a, b) => b.utilization - a.utilization || b.count - a.count);

  const hourBuckets = new Map<number, number>();
  for (const b of approved) {
    for (let h = Math.floor(b.start / 60); h < Math.ceil(b.end / 60); h++) hourBuckets.set(h, (hourBuckets.get(h) ?? 0) + 1);
  }
  let peakHour = -1;
  let peakCount = 0;
  hourBuckets.forEach((v, h) => {
    if (v > peakCount) {
      peakCount = v;
      peakHour = h;
    }
  });

  return {
    total: inScope.length,
    approved: approved.length,
    rejected: inScope.filter((b) => b.status === 'ditolak').length,
    cancelled: inScope.filter((b) => b.status === 'dibatalkan').length,
    use: usagePct(inScope, Math.max(1, scopeRooms.length), days),
    approvalRate: decided.length ? approved.length / decided.length : 0,
    byBuilding,
    rooms,
    peakHour: peakHour >= 0 ? { start: peakHour * 60, end: (peakHour + 1) * 60 } : null,
    bookings: inScope,
  };
}
