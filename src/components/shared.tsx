// Kartu pengajuan, kartu ruangan, dan label yang dipakai banyak halaman
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { buildingOf, isOverdue, roomById, userById } from '@/data/logic';
import type { Booking, DB, Room, User } from '@/data/types';
import { CLOSE, dateTiny, hm, range } from '@/lib/time';
import { C, F, R, S } from '@/theme';
import { Badge, RoomVisual, StatusChip, T } from './ui';

export function roomLoc(db: DB, r: Room | undefined) {
  if (!r) return '';
  const b = buildingOf(db, r)?.name ?? '';
  return r.univ ? b : `${b} · Lantai ${r.floor}`;
}

export function kindOf(u: User) {
  return u.kind ?? (u.email.includes('@student.') ? 'mhs' : 'dosen');
}

export function ident(u: User | undefined) {
  if (!u) return '';
  const k = kindOf(u);
  if (k === 'mhs') return [u.idNumber, u.unit || 'Mahasiswa'].filter(Boolean).join(' · ');
  if (k === 'dosen') return `Dosen/Pegawai${u.unit ? ` · ${u.unit}` : ''}`;
  return u.unit;
}

export function roleLine(u: User) {
  if (u.role === 'admin_gedung') return `Admin Gedung/Fakultas · ${u.unit}`;
  if (u.role === 'pimpinan') return 'Admin Pusat/Pimpinan';
  const k = kindOf(u);
  if (k === 'mhs') return `Mahasiswa${u.unit ? ` · ${u.unit}` : ''}`;
  if (k === 'dosen') return `Dosen/Pegawai${u.unit ? ` · ${u.unit}` : ''}`;
  return u.unit;
}

export function levelLabel(b: Booking) {
  return b.level === 'universitas' ? 'Universitas' : 'Gedung/Fakultas';
}

export function approverLabel(db: DB, b: Booking) {
  const r = roomById(db, b.roomId);
  if (b.level === 'universitas' || r?.univ) return 'Admin Pusat';
  const admin = db.users.find((u) => u.role === 'admin_gedung' && (u.buildingIds ?? []).includes(r?.buildingId ?? ''));
  return admin?.name ?? 'Admin gedung';
}

export function roomKind(r: Room) {
  if (r.type) return r.type;
  if (/rapat/i.test(r.name)) return 'Ruang rapat';
  if (/auditorium|aula|hall/i.test(r.name)) return 'Aula';
  return 'Ruang kelas';
}

export function RedHeader({ children, bottom = 44 }: { children: ReactNode; bottom?: number }) {
  const insets = useSafeAreaInsets();
  return <View style={{ backgroundColor: C.brand, paddingTop: insets.top + 6, paddingHorizontal: S.xl, paddingBottom: bottom }}>{children}</View>;
}

export function BookingCard({ db, b, onPress, withNumber }: { db: DB; b: Booking; onPress: () => void; withNumber?: boolean }) {
  const room = roomById(db, b.roomId);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {withNumber ? (
        <View style={styles.between}>
          <T v="tiny" color={C.muted} tabular>
            {b.id}
          </T>
          <StatusChip status={b.status} />
        </View>
      ) : null}
      <T v="label">{b.title}</T>
      <T v="small" color={withNumber ? C.ink2 : C.ink3} tabular>
        {room?.name} · {dateTiny(b.date)} · {range(b.start, b.end)}
      </T>
      {!withNumber ? <StatusChip status={b.status} /> : null}
    </Pressable>
  );
}

export function ReviewCard({ db, b, onPress, withNumber, now }: { db: DB; b: Booking; onPress: () => void; withNumber?: boolean; now: number }) {
  const room = roomById(db, b.roomId);
  const user = userById(db, b.userId);
  const late = isOverdue(b, now);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {withNumber ? (
        <View style={styles.between}>
          <T v="tiny" color={C.muted} tabular>
            {b.id}
          </T>
          {late ? <Badge small label="Lewat batas" fg="#FFFFFF" bg={C.brand} /> : <StatusChip status={b.status} />}
        </View>
      ) : (
        <View style={styles.between}>
          <T v="label" style={{ flex: 1 }}>
            {b.title}
          </T>
          {late ? <Badge small label="Lewat batas" fg="#FFFFFF" bg={C.brand} /> : null}
        </View>
      )}
      {withNumber ? <T v="label">{b.title}</T> : null}
      <T v="small" color={C.ink2}>
        {user?.name ?? b.org} · {ident(user)}
      </T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <T v="small" style={{ fontFamily: F.medium, fontSize: 12.5, flexShrink: 1 }}>
          {room?.univ ? buildingOf(db, room)?.name : room?.name}
        </T>
        <T v="small" color={C.ink3} style={{ fontSize: 12.5, flexShrink: 1 }}>
          {dateTiny(b.date)}
        </T>
        <T v="small" color={C.ink3} style={{ fontSize: 12.5, flexShrink: 1 }} tabular>
          {range(b.start, b.end)}
        </T>
        {withNumber ? null : (
          <T v="small" color={C.ink3} style={{ fontSize: 12.5, marginLeft: 'auto', flexShrink: 0 }} tabular>
            {b.participants}/{room?.capacity}
          </T>
        )}
      </View>
    </Pressable>
  );
}

export function RoomRow({ db, room, right, note, onPress }: { db: DB; room: Room; right?: ReactNode; note?: ReactNode; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.roomRow, pressed && styles.pressed]}>
      <RoomVisual room={room} style={{ width: 52, height: 52, borderRadius: 10 }} />
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <T v="label" numberOfLines={1}>
          {room.name}
        </T>
        <T v="small" color={C.ink3}>
          {roomLoc(db, room)} · {room.capacity} orang
        </T>
        {note}
      </View>
      {right}
    </Pressable>
  );
}

export function UntilLabel({ until }: { until: number }) {
  return (
    <T v="small" color={C.ok} style={{ fontFamily: F.semibold, fontSize: 12.5 }} tabular>
      {until >= CLOSE ? `Sampai ${hm(CLOSE)}` : `s.d. ${hm(until)}`}
    </T>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: R.card, paddingHorizontal: S.lg, paddingVertical: 14, gap: 6 },
  pressed: { backgroundColor: '#FAFAFA', transform: [{ scale: 0.99 }] },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  roomRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: R.card, paddingVertical: 10, paddingLeft: 10, paddingRight: 14 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, borderRadius: 22, backgroundColor: C.sunken, paddingHorizontal: 14, marginBottom: 4 },
  searchInput: { flex: 1, fontFamily: F.regular, fontSize: 15, color: C.ink },
  pickRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: C.line, gap: 10 },
});
