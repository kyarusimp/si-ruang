// Beranda admin, dipakai AG-01 dan AP-01
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { isOverdue, monthBookings, reviewQueue, usagePct } from '@/data/logic';
import { useMe, useStore } from '@/data/store';
import { addDays, dateLong, dayMonth, monthLabel, monthKey, toISO, todayISO, weekday } from '@/lib/time';
import { useNow } from '@/lib/useNow';
import { C, R, S } from '@/theme';
import { IconBell, IconClock } from './icons';
import { RedHeader, ReviewCard } from './shared';
import { Card, IconButton, Screen, Section, T, TextLink } from './ui';

export function DashboardHome() {
  const { db } = useStore();
  const me = useMe();
  const router = useRouter();
  const now = useNow();
  const today = todayISO(now);
  const isAG = me.role === 'admin_gedung';

  const queue = reviewQueue(db, me);
  const pending = queue
    .filter((b) => b.status === 'menunggu' && b.date >= today)
    .sort((a, b) => Number(isOverdue(b, now)) - Number(isOverdue(a, now)) || a.createdAt - b.createdAt);
  const late = pending.filter((b) => isOverdue(b, now));
  const unread = db.notifications.some((n) => n.userId === me.id && !n.read);

  let summary: [string | number, string][];
  let sumLabel: string;
  if (isAG) {
    const mon = addDays(today, -((weekday(today) + 6) % 7));
    const sun = addDays(mon, 6);
    const decidedIn = (status: string) =>
      queue.filter((b) => b.status === status && b.reviewedAt && toISO(new Date(b.reviewedAt)) >= mon && toISO(new Date(b.reviewedAt)) <= sun).length;
    sumLabel = `Minggu ini · ${dayMonth(mon)}–${dayMonth(sun)}`;
    summary = [
      [pending.length, 'Menunggu'],
      [decidedIn('disetujui'), 'Disetujui'],
      [decidedIn('ditolak'), 'Ditolak'],
    ];
  } else {
    const ym = monthKey(today);
    const month = monthBookings(db, ym, today);
    const activeRooms = db.rooms.filter((r) => r.status === 'aktif').length;
    sumLabel = monthLabel(ym);
    summary = [
      [month.length, 'Peminjaman'],
      [pending.length, 'Menunggu final'],
      [`${usagePct(month, activeRooms, Number(today.slice(8, 10)))}%`, 'Pemakaian'],
    ];
  }
  const openReq = (id: string) => router.push({ pathname: '/periksa/[id]', params: { id } });
  const h = new Date(now).getHours() + new Date(now).getMinutes() / 60;
  const greet = h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';

  return (
    <Screen tabScreen noTopInset lightStatus padded={false}>
      <RedHeader bottom={22}>
        <View style={{ gap: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <T v="small" color={C.brandTint}>
                {dateLong(today)}
              </T>
              <T v="title" color="#FFFFFF" style={{ fontSize: 22 }}>
                {greet}
              </T>
              <T v="small" color={C.brandTint}>
                {isAG ? me.name : 'Pimpinan · Telkom University'}
              </T>
            </View>
            <IconButton icon={IconBell} label="Notifikasi" color="#FFFFFF" outlined dot={unread && C.bell} onPress={() => router.push('/notifikasi')} />
          </View>
          <View style={{ gap: 8 }}>
            <T v="tiny" color={C.brandTint}>
              {sumLabel}
            </T>
            <View style={styles.summary}>
              {summary.map(([v, label], i) => (
                <View key={label} style={[styles.sumCell, i > 0 && { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.22)' }]}>
                  <T v="display" color="#FFFFFF" tabular style={{ fontSize: 24 }}>
                    {v}
                  </T>
                  <T v="tiny" color={C.brandTint}>
                    {label}
                  </T>
                </View>
              ))}
            </View>
          </View>
        </View>
      </RedHeader>

      <View style={{ padding: S.page, paddingBottom: 28, gap: 16 }}>
        {late.length ? (
          <Pressable onPress={() => openReq(late[0].id)} accessibilityRole="alert" style={({ pressed }) => [styles.late, pressed && { opacity: 0.85 }]}>
            <View style={{ marginTop: 1 }}>
              <IconClock />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T v="textStrong" color={C.badInk} style={{ fontSize: 13.5 }}>
                {late.length} pengajuan lewat batas waktu
              </T>
              <T v="small" color={C.badInk} style={{ fontSize: 13.5, lineHeight: 19 }}>
                {late[0].title} menunggu sejak {dayMonth(toISO(new Date(late[0].createdAt)))}.
              </T>
            </View>
          </Pressable>
        ) : null}

        <Section
          title={isAG ? 'Perlu diperiksa' : 'Menunggu persetujuan'}
          action={<TextLink title={isAG ? 'Lihat semua' : 'Lihat rekap'} onPress={() => router.navigate(isAG ? '/admin/antrean' : '/pimpinan/rekap')} />}>
          {pending.length ? (
            <View style={{ gap: 10 }}>
              {pending.map((b) => (
                <ReviewCard key={b.id} db={db} b={b} now={now} onPress={() => openReq(b.id)} />
              ))}
            </View>
          ) : (
            <Card style={{ paddingHorizontal: S.lg, paddingVertical: 20 }}>
              <T v="text" color={C.ink3} center>
                Tidak ada pengajuan yang menunggu
              </T>
            </Card>
          )}
        </Section>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: R.card },
  sumCell: { flex: 1, paddingVertical: 12, paddingHorizontal: 14, gap: 2 },
  late: { flexDirection: 'row', gap: 10, borderRadius: R.card, backgroundColor: C.badSoft, paddingHorizontal: 14, paddingVertical: 12 },
});
