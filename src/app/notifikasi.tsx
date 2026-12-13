// PM-11 / AG-07 / AP-04 Notifikasi (UC-10, UC-14)
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconNote } from '@/components/icons';
import { Screen, T, TextLink, TopBar } from '@/components/ui';
import { useMe, useStore } from '@/data/store';
import type { Notification } from '@/data/types';
import { when } from '@/lib/time';
import { C, F, S } from '@/theme';
import { useNow } from '@/lib/useNow';

const KIND = {
  ok: { icon: 'ok', fg: C.ok, bg: C.okSoft },
  wait: { icon: 'wait', fg: C.warn, bg: C.warnSoft },
  no: { icon: 'no', fg: C.bad, bg: C.badSoft },
  cancel: { icon: 'cancel', fg: C.mute, bg: C.muteSoft },
} as const;

function kindOf(n: Notification) {
  const t = n.title.toLowerCase();
  if (t.includes('disetujui')) return KIND.ok;
  if (t.includes('ditolak')) return KIND.no;
  if (t.includes('dibatalkan')) return KIND.cancel;
  return KIND.wait;
}

export default function Notifikasi() {
  const { db, markAllRead } = useStore();
  const me = useMe();
  const router = useRouter();
  const now = useNow();
  const list = db.notifications.filter((n) => n.userId === me.id).sort((a, b) => b.createdAt - a.createdAt);
  const unread = list.some((n) => !n.read);
  const peminjam = me.role === 'peminjam';

  return (
    <Screen
      bg={C.surface}
      headerBg={C.surface}
      padded={false}
      header={<TopBar title="Notifikasi" right={unread ? <View style={{ paddingHorizontal: 12 }}><TextLink title="Tandai dibaca" onPress={markAllRead} /></View> : undefined} />}>
      {list.map((n) => {
        const k = kindOf(n);
        return (
          <Pressable
            key={n.id}
            disabled={!n.bookingId}
            onPress={() => router.push({ pathname: peminjam ? '/detail/[id]' : '/periksa/[id]', params: { id: n.bookingId! } })}
            style={({ pressed }) => [styles.row, !n.read && { backgroundColor: C.brandWash }, pressed && { opacity: 0.8 }]}>
            {peminjam ? (
              <View style={[styles.icon, { backgroundColor: k.bg }]}>
                <IconNote kind={k.icon} color={k.fg} />
              </View>
            ) : (
              <View style={[styles.dot, { backgroundColor: n.read ? 'transparent' : C.brand, marginTop: 6 }]} />
            )}
            <View style={{ flex: 1, gap: 3 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
                <T v="text" style={{ flex: 1, fontFamily: n.read ? F.medium : F.semibold }}>
                  {n.title}
                </T>
                <T v="tiny" color={C.muted} tabular>
                  {when(n.createdAt, now)}
                </T>
              </View>
              <T v="small" color={C.ink2} style={{ lineHeight: 19 }}>
                {n.body}
              </T>
            </View>
            {peminjam ? <View style={[styles.dot, { backgroundColor: n.read ? 'transparent' : C.brand, marginTop: 6 }]} /> : null}
          </Pressable>
        );
      })}
      {!list.length ? (
        <T v="text" color={C.ink3} center style={{ paddingVertical: 40, paddingHorizontal: S.xl }}>
          Belum ada notifikasi
        </T>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, paddingVertical: 14, paddingLeft: S.lg, paddingRight: 18, borderBottomWidth: 1, borderBottomColor: C.line },
  icon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
