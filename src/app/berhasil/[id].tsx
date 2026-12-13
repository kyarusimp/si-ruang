// PM-07 Pengajuan terkirim
import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';

import { IconCheck } from '@/components/icons';
import { approverLabel, levelLabel, roomLoc } from '@/components/shared';
import { Button, Card, DL, Screen, T } from '@/components/ui';
import { roomById } from '@/data/logic';
import { useStore } from '@/data/store';
import { dateLong, range } from '@/lib/time';
import { C, R, S } from '@/theme';

export default function Berhasil() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db } = useStore();
  const router = useRouter();
  const b = db.bookings.find((x) => x.id === id);
  const room = b ? roomById(db, b.roomId) : undefined;

  return (
    <Screen contentStyle={{ flexGrow: 1, paddingTop: 34, paddingBottom: 28, gap: 22 }}>
      <View style={{ gap: 16, paddingHorizontal: 4 }}>
        <View style={{ width: 52, height: 52, borderRadius: R.card, backgroundColor: C.ok, alignItems: 'center', justifyContent: 'center' }}>
          <IconCheck size={26} color="#FFFFFF" />
        </View>
        <T v="display" style={{ fontSize: 24 }}>
          Pengajuan terkirim
        </T>
      </View>

      {b ? (
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: S.lg, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <T v="small" color={C.muted}>
              Nomor pengajuan
            </T>
            <T v="label" tabular>
              {b.id}
            </T>
          </View>
          <View style={{ padding: S.lg }}>
            <DL
              keyWidth={104}
              rows={[
                ['Kegiatan', <T key="k" v="textStrong">{b.title}</T>],
                ['Ruangan', room ? `${room.name} · ${roomLoc(db, room)}` : '-'],
                ['Tanggal', dateLong(b.date)],
                ['Jam', range(b.start, b.end)],
                ['Peserta', `${b.participants} orang`],
                ['Tingkat', levelLabel(b)],
                ['Diteruskan ke', approverLabel(db, b)],
              ]}
            />
          </View>
        </Card>
      ) : null}

      <View style={{ marginTop: 'auto', gap: 10 }}>
        <Button title="Lihat detail" onPress={() => router.replace({ pathname: '/detail/[id]', params: { id } })} style={{ flex: 0 }} />
        <Button title="Ke beranda" variant="secondary" onPress={() => router.replace('/beranda')} style={{ flex: 0 }} />
      </View>
    </Screen>
  );
}
