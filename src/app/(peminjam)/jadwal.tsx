// PM-03 Jadwal ruangan (UC-02, UC-13)
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ArrowBtn, DatePickerSheet, WeekStrip } from '@/components/calendar';
import { IconChevronDown } from '@/components/icons';
import { ident, roomLoc } from '@/components/shared';
import { Badge, Button, Card, DL, PageHeader, Screen, Sheet, T, TextLink } from '@/components/ui';
import { isActive, roomById, timeline, userById } from '@/data/logic';
import { useStore } from '@/data/store';
import type { Slot } from '@/data/types';
import { dateLong, dayParts, hm, nowMinutes, range, todayISO, addDays } from '@/lib/time';
import { useNow } from '@/lib/useNow';
import { C, chip, F, S } from '@/theme';

const CAPS: [number, string][] = [
  [0, 'Semua'],
  [20, '≥ 20 orang'],
  [40, '≥ 40 orang'],
  [80, '≥ 80 orang'],
];

type Busy = Exclude<Slot, { kind: 'kosong' }>;
type Free = Extract<Slot, { kind: 'kosong' }>;

const shortName = (code: string, name: string) => (/^KU/.test(code) ? code : name.replace('Gedung ', '').replace('Telkom University ', ''));

export default function Jadwal() {
  const { db } = useStore();
  const router = useRouter();
  const params = useLocalSearchParams<{ roomId?: string; date?: string; cari?: string }>();
  const now = useNow();
  const today = todayISO(now);
  const nowM = nowMinutes(now);

  const startRoom = roomById(db, params.roomId ?? 'ku3-04-13');
  const [building, setBuilding] = useState(startRoom?.buildingId ?? 'all');
  const [minCap, setMinCap] = useState(0);
  const [filter, setFilter] = useState<'g' | 'c' | null>(params.cari ? 'g' : null);
  const [roomId, setRoomId] = useState(startRoom?.id ?? '');
  const [date, setDate] = useState(params.date ?? today);
  const [calOpen, setCalOpen] = useState(false);
  const [info, setInfo] = useState<Busy | null>(null);

  const paramKey = `${params.roomId ?? ''}|${params.date ?? ''}|${params.cari ?? ''}`;
  const [seenKey, setSeenKey] = useState(paramKey);
  if (paramKey !== seenKey) {
    setSeenKey(paramKey);
    const r = params.roomId ? roomById(db, params.roomId) : undefined;
    if (r) {
      setRoomId(r.id);
      setBuilding(r.buildingId);
      setMinCap(0);
    }
    if (params.date) setDate(params.date);
    if (params.cari) setFilter('g');
  }

  const rooms = db.rooms.filter((r) => r.status === 'aktif' && (building === 'all' || r.buildingId === building) && r.capacity >= minCap);
  const room = rooms.find((r) => r.id === roomId) ?? rooms[0];
  const slots = room ? timeline(db, room.id, date) : [];
  const marks = new Set(room ? db.bookings.filter((b) => b.roomId === room.id && isActive(b)).map((b) => b.date) : []);
  const month = dayParts(date);
  const isToday = date === today;
  const pastDay = date < today;
  const isPast = (s: Slot) => pastDay || (isToday && s.end <= nowM);

  const pickDate = (d: string) => {
    setDate(d);
    setCalOpen(false);
  };

  const openSlot = (s: Free) => {
    if (!room) return;
    const start = Math.max(s.start, isToday ? Math.ceil(nowM / 60) * 60 : s.start);
    const end = Math.min(s.end, start + 120);
    if (end <= start) return;
    router.push({ pathname: '/ajukan', params: { roomId: room.id, date, start: String(start), end: String(end) } });
  };

  const bLabel = building === 'all' ? 'Semua' : (() => {
    const b = db.buildings.find((x) => x.id === building);
    return b ? shortName(b.code, b.name) : '';
  })();
  const cLabel = CAPS.find(([n]) => n === minCap)?.[1] ?? 'Semua';

  return (
    <Screen
      tabScreen
      headerBg={C.surface}
      header={
        <PageHeader title="Jadwal Ruangan" flush>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: S.xl }}>
            <FilterChip label="Gedung" value={bLabel} onPress={() => setFilter('g')} />
            <FilterChip label="Kapasitas" value={cLabel} onPress={() => setFilter('c')} />
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12 }}>
            {rooms.map((r) => {
              const on = r.id === room?.id;
              return (
                <Pressable
                  key={r.id}
                  onPress={() => {
                    setRoomId(r.id);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  style={[styles.roomTab, on && { borderBottomColor: C.brand }]}>
                  <Text style={[styles.roomTabText, { color: on ? C.brand : C.ink3 }]}>{r.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </PageHeader>
      }
      contentStyle={{ paddingTop: 14, gap: 14 }}>
      {!room ? (
        <View style={{ alignItems: 'center', gap: 8, marginTop: 36 }}>
          <T v="label">Tidak ada ruangan yang sesuai</T>
          <Button
            title="Reset filter"
            variant="secondary"
            compact
            onPress={() => {
              setBuilding('all');
              setMinCap(0);
            }}
          />
        </View>
      ) : (
        <>
          <View style={styles.roomLine}>
            <View style={{ flex: 1, gap: 2 }}>
              <T v="label">{room.name}</T>
              <T v="small" color={C.ink3}>
                {roomLoc(db, room)} · {room.capacity} orang
              </T>
            </View>
            <TextLink title="Detail" onPress={() => router.push({ pathname: '/ruangan/[id]', params: { id: room.id } })} />
          </View>

          <Card style={{ paddingHorizontal: 10, paddingTop: 10, paddingBottom: 8 }}>
            <View style={styles.calHead}>
              <Pressable onPress={() => setCalOpen(true)} style={styles.monthBtn} accessibilityLabel="Buka kalender">
                <T v="label">
                  {month.month} {month.year}
                </T>
                <IconChevronDown color={C.ink} />
              </Pressable>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                {!isToday ? (
                  <Pressable onPress={() => pickDate(today)} hitSlop={6} style={styles.todayBtn} accessibilityLabel="Ke hari ini">
                    <T v="smallStrong" color={C.brand}>
                      Hari ini
                    </T>
                  </Pressable>
                ) : null}
                <ArrowBtn dir="l" label="Minggu sebelumnya" onPress={() => pickDate(addDays(date, -7))} />
                <ArrowBtn dir="r" label="Minggu berikutnya" onPress={() => pickDate(addDays(date, 7))} />
              </View>
            </View>
            <WeekStrip value={date} onPick={pickDate} marks={marks} allowPast />
          </Card>

          <T v="label" style={{ paddingHorizontal: 4 }}>
            {dateLong(date)}
          </T>

          <View style={{ gap: 6 }}>
            {slots.map((s, i) => (
              <View key={`${s.start}-${i}`} style={{ flexDirection: 'row', gap: 10 }}>
                <T v="tiny" color={C.ink3} tabular style={{ width: 40, paddingTop: 12 }}>
                  {hm(s.start)}
                </T>
                {s.kind === 'kosong' ? (
                  <FreeSlot slot={s} past={isPast(s)} onPress={() => openSlot(s)} />
                ) : (
                  <BusySlot slot={s} onPress={() => setInfo(s)} />
                )}
              </View>
            ))}
          </View>
          {pastDay ? (
            <T v="tiny" color={C.muted}>
              Tanggal ini sudah lewat. Jadwal ditampilkan sebagai riwayat.
            </T>
          ) : null}
        </>
      )}

      <DatePickerSheet visible={calOpen} value={date} onPick={pickDate} onClose={() => setCalOpen(false)} minDate={null} />

      <Sheet visible={filter !== null} onClose={() => setFilter(null)} title={filter === 'g' ? 'Pilih gedung' : 'Kapasitas ruangan'}>
        <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 520 }}>
          {filter === 'g'
            ? [{ id: 'all', code: '', name: 'Semua gedung', group: '' }, ...db.buildings].map((b, i, arr) => (
                <View key={b.id}>
                  {b.group && b.group !== arr[i - 1]?.group ? (
                    <T v="tinyStrong" color="#8F8F8F" style={styles.groupHead}>
                      {b.group}
                    </T>
                  ) : null}
                  <Option
                    label={/^KU/.test(b.code) ? `${b.code} · ${b.name}` : b.name}
                    on={building === b.id}
                    onPress={() => {
                      setBuilding(b.id);
                      setFilter(null);
                    }}
                  />
                </View>
              ))
            : CAPS.map(([n, label]) => (
                <Option
                  key={n}
                  label={label}
                  on={minCap === n}
                  onPress={() => {
                    setMinCap(n);
                    setFilter(null);
                  }}
                />
              ))}
        </ScrollView>
      </Sheet>

      <Sheet visible={!!info} onClose={() => setInfo(null)}>
        {info ? renderInfo(info) : null}
      </Sheet>
    </Screen>
  );

  function renderInfo(slot: Busy) {
    const pending = slot.kind === 'booking' && slot.booking.status === 'menunggu';
    const user = slot.kind === 'booking' ? userById(db, slot.booking.userId) : undefined;
    return (
      <View style={{ gap: 16 }}>
        <View style={{ gap: 8 }}>
          <Badge label={pending ? 'Menunggu Persetujuan' : 'Terpakai'} fg={pending ? C.warn : C.ink2} bg={pending ? C.warnSoft : C.muteSoft} />
          <T v="h2">{slot.kind === 'kuliah' ? slot.title : slot.booking.title}</T>
        </View>
        <DL
          rows={[
            [
              'Peminjam',
              <View key="p" style={{ gap: 2 }}>
                <T v="textStrong">{slot.kind === 'kuliah' ? slot.org : (user?.name ?? slot.booking.org)}</T>
                {slot.kind === 'booking' ? (
                  <T v="small" color={C.ink3} tabular>
                    {ident(user)}
                  </T>
                ) : null}
              </View>,
            ],
            ['Ruangan', room?.name ?? ''],
            ['Tanggal', dateLong(date)],
            ['Jam', range(slot.start, slot.end)],
          ]}
        />
        <Button title="Tutup" variant="secondary" onPress={() => setInfo(null)} style={{ flex: 0, minHeight: 48 }} />
      </View>
    );
  }
}

function FilterChip({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  const c = chip(false);
  return (
    <Pressable onPress={onPress} style={[styles.filter, { backgroundColor: c.backgroundColor, borderColor: c.borderColor }]}>
      <Text style={[styles.filterText, { color: c.color, opacity: 0.7 }]}>{label}</Text>
      <Text style={[styles.filterText, { color: c.color }]}>{value}</Text>
      <IconChevronDown size={14} color={c.color} />
    </Pressable>
  );
}

function Option({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.option, pressed && { backgroundColor: '#FAFAFA' }]}>
      <T v="body" style={on ? { fontFamily: F.semibold } : undefined}>
        {label}
      </T>
      <View style={[styles.radio, on && { borderWidth: 6, borderColor: C.brand }]} />
    </Pressable>
  );
}

function FreeSlot({ slot, past, onPress }: { slot: Free; past: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={past}
      accessibilityState={{ disabled: past }}
      style={({ pressed }) => [styles.slot, past ? styles.slotPast : styles.slotFree, pressed && { transform: [{ scale: 0.99 }] }]}>
      <View style={styles.slotTitle}>
        <View style={[styles.slotDot, { backgroundColor: past ? '#CCCCCC' : C.okDot }]} />
        <T v="textStrong" color={past ? C.faint : C.ink}>
          {past ? 'Lewat' : 'Tersedia'}
        </T>
      </View>
      <T v="small" color={C.ink3} tabular style={styles.slotSub}>
        {range(slot.start, slot.end)}
      </T>
    </Pressable>
  );
}

function BusySlot({ slot, onPress }: { slot: Busy; onPress: () => void }) {
  const pending = slot.kind === 'booking' && slot.booking.status === 'menunggu';
  const title = slot.kind === 'kuliah' ? slot.title : slot.booking.title;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.slot, pending ? styles.slotPending : styles.slotBusy, pressed && { opacity: 0.85 }]}>
      <View style={styles.slotTitle}>
        <View style={[styles.slotDot, { backgroundColor: pending ? C.warnDot : C.faint }]} />
        <T v="textStrong" color={pending ? C.ink : C.ink2} numberOfLines={1} style={{ flex: 1 }}>
          {title}
        </T>
      </View>
      <T v="small" color={C.ink3} tabular style={styles.slotSub}>
        {range(slot.start, slot.end)}
        {pending ? ' · menunggu' : ''}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  filter: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingLeft: 12, paddingRight: 10, borderRadius: 18, borderWidth: 1 },
  filterText: { fontFamily: F.regular, fontSize: 13 },
  roomTab: { height: 44, paddingHorizontal: 10, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  roomTabText: { fontFamily: F.semibold, fontSize: 14, fontVariant: ['tabular-nums'] },
  roomLine: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 },
  calHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2, paddingBottom: 6 },
  monthBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 8 },
  todayBtn: { height: 34, paddingHorizontal: 8, justifyContent: 'center' },
  groupHead: { paddingTop: 14, paddingBottom: 4, paddingHorizontal: 2 },
  option: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: C.line, paddingHorizontal: 2 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#CCCCCC' },
  slot: { flex: 1, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 12, gap: 3, borderWidth: 1 },
  slotFree: { backgroundColor: C.surface, borderColor: '#E3E3E3' },
  slotPast: { backgroundColor: '#FAFAFA', borderColor: C.line },
  slotBusy: { backgroundColor: C.bg, borderColor: C.bg },
  slotPending: { backgroundColor: C.surface, borderColor: '#CFCFCF', borderStyle: 'dashed' },
  slotTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  slotDot: { width: 8, height: 8, borderRadius: 4 },
  slotSub: { paddingLeft: 16, fontSize: 12.5 },
});
