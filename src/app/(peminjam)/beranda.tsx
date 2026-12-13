// PM-02 Beranda peminjam
import { useRouter } from 'expo-router';
import type { ComponentType } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconBell, IconCalendar, IconHistory, IconPlus, IconSearch } from '@/components/icons';
import { RedHeader, RoomRow, UntilLabel, roleLine } from '@/components/shared';
import { Card, IconButton, Screen, Section, StatusChip, T, TextLink } from '@/components/ui';
import { freeNow, isActive, roomById } from '@/data/logic';
import { useMe, useStore } from '@/data/store';
import { dateTiny, hm, nowMinutes, range, todayISO } from '@/lib/time';
import { useNow } from '@/lib/useNow';
import { C, F, R, S } from '@/theme';

export default function Beranda() {
  const { db } = useStore();
  const me = useMe();
  const router = useRouter();
  const now = useNow();
  const today = todayISO(now);

  const unread = db.notifications.some((n) => n.userId === me.id && !n.read);
  const running = db.bookings
    .filter((b) => b.userId === me.id && isActive(b) && b.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)
    .slice(0, 2);
  const free = freeNow(db, now).slice(0, 3);
  const first = me.kind === 'org' || me.kind === 'unit' ? me.name : me.name.split(' ')[0];

  return (
    <Screen tabScreen noTopInset lightStatus padded={false}>
      <RedHeader>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ gap: 4, flex: 1 }}>
            <T v="display" color="#FFFFFF" style={{ fontSize: 24 }}>
              Halo, {first}
            </T>
            <T v="small" color={C.brandTint}>
              {roleLine(me)}
            </T>
          </View>
          <IconButton icon={IconBell} label="Notifikasi" color="#FFFFFF" outlined dot={unread && C.bell} onPress={() => router.push('/notifikasi')} />
        </View>
      </RedHeader>

      <View style={{ marginTop: -24, paddingHorizontal: S.page, paddingBottom: 28, gap: 22 }}>
        <Pressable onPress={() => router.navigate({ pathname: '/jadwal', params: { cari: String(Date.now()) } })} style={({ pressed }) => [styles.search, pressed && { transform: [{ scale: 0.99 }] }]}>
          <IconSearch />
          <T v="body" color={C.muted}>
            Cari ruangan
          </T>
        </Pressable>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Tile icon={IconPlus} label="Ajukan" onPress={() => router.push('/ajukan')} />
          <Tile icon={IconCalendar} label="Cek jadwal" onPress={() => router.navigate('/jadwal')} />
          <Tile icon={IconHistory} label="Riwayat" onPress={() => router.navigate({ pathname: '/pengajuan', params: { tab: 'riwayat' } })} />
        </View>

        <Section title="Pengajuan berjalan">
          {running.length ? (
            <Card>
              {running.map((b, i) => {
                const room = roomById(db, b.roomId);
                return (
                  <Pressable
                    key={b.id}
                    onPress={() => router.push({ pathname: '/detail/[id]', params: { id: b.id } })}
                    style={({ pressed }) => [styles.runRow, i < running.length - 1 && styles.sep, pressed && { backgroundColor: '#FAFAFA' }]}>
                    <T v="label">{b.title}</T>
                    <T v="small" color={C.ink3} tabular>
                      {room?.name} · {dateTiny(b.date)} · {range(b.start, b.end)}
                    </T>
                    <View style={{ alignSelf: 'stretch' }}>
                      <StatusChip status={b.status} stretch />
                    </View>
                  </Pressable>
                );
              })}
            </Card>
          ) : (
            <Card style={styles.emptyRow}>
              <T v="text" color={C.ink3}>
                Belum ada pengajuan
              </T>
              <TextLink title="Ajukan" onPress={() => router.push('/ajukan')} />
            </Card>
          )}
        </Section>

        <Section
          title="Kosong sekarang"
          action={
            <T v="small" color={C.muted} tabular>
              Pukul {hm(nowMinutes(now))}
            </T>
          }>
          {free.length ? (
            <View style={{ gap: 10 }}>
              {free.map(({ room, until }) => (
                <RoomRow key={room.id} db={db} room={room} right={<UntilLabel until={until} />} onPress={() => router.push({ pathname: '/ruangan/[id]', params: { id: room.id } })} />
              ))}
            </View>
          ) : (
            <Card style={{ paddingHorizontal: S.lg, paddingVertical: 18 }}>
              <T v="text" color={C.ink3}>
                Tidak ada ruangan kosong saat ini
              </T>
            </Card>
          )}
        </Section>
      </View>
    </Screen>
  );
}

function Tile({ icon: Icon, label, onPress }: { icon: ComponentType<{ size?: number; color?: string }>; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.tile, pressed && { transform: [{ scale: 0.97 }], backgroundColor: '#FAFAFA' }]}>
      <View style={{ height: 26, justifyContent: 'center' }}>
        <Icon size={22} color={C.brand} />
      </View>
      <T v="small" style={{ fontFamily: F.medium }}>
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  search: {
    height: 52,
    borderRadius: R.card,
    backgroundColor: C.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: S.lg,
    boxShadow: '0 6px 20px -10px rgba(0,0,0,0.25)',
  },
  tile: { flex: 1, borderRadius: R.card, backgroundColor: C.surface, paddingTop: 14, paddingBottom: 12, paddingHorizontal: 8, alignItems: 'center', gap: 6 },
  runRow: { paddingHorizontal: S.lg, paddingVertical: 14, gap: 6, backgroundColor: C.surface },
  sep: { borderBottomWidth: 1, borderBottomColor: C.line },
  emptyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.lg, paddingVertical: 18 },
});
