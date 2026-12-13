// PM-04 Detail ruangan (UC-03)
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { IconBack, IconNext } from '@/components/icons';
import { roomKind, roomLoc } from '@/components/shared';
import { Button, Empty, Notice, RoomPhoto, Screen, T, useBack } from '@/components/ui';
import { roomById, timeline } from '@/data/logic';
import { useStore } from '@/data/store';
import { todayISO } from '@/lib/time';
import { useNow } from '@/lib/useNow';
import { C, F, R, S } from '@/theme';

const CAPTIONS = ['Pintu masuk', 'Area depan', 'Kursi', 'Belakang'];

export default function RoomDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, me } = useStore();
  const router = useRouter();
  const back = useBack();
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  const now = useNow();
  const room = roomById(db, id);

  if (!room) {
    return (
      <Screen>
        <Empty title="Ruangan tidak ditemukan" action={<Button title="Kembali" compact onPress={back} />} />
      </Screen>
    );
  }
  const free = timeline(db, room.id, todayISO(now)).filter((s) => s.kind === 'kosong').length;
  const peminjam = me?.role === 'peminjam';
  const photos = room.photos;
  const i = Math.min(page, Math.max(0, photos.length - 1));
  const caption = (k: number) => (photos[k]?.startsWith('sample:') ? (CAPTIONS[k] ?? `Foto ${k + 1}`) : `Foto ${k + 1}`);

  return (
    <Screen
      bg={C.surface}
      padded={false}
      noTopInset
      footer={
        peminjam ? (
          <>
            <Button title="Lihat jadwal" variant="secondary" width={130} onPress={() => router.push({ pathname: '/jadwal', params: { roomId: room.id } })} />
            <Button title="Ajukan Peminjaman" disabled={room.status !== 'aktif'} onPress={() => router.push({ pathname: '/ajukan', params: { roomId: room.id } })} />
          </>
        ) : undefined
      }>
      <View style={styles.hero}>
        {photos.length ? (
          <>
            <RoomPhoto uri={photos[i]} variant="big" style={StyleSheet.absoluteFill} />
            <View style={styles.caption} pointerEvents="none">
              <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} preserveAspectRatio="none">
                <Defs>
                  <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#000000" stopOpacity={0} />
                    <Stop offset="1" stopColor="#000000" stopOpacity={0.5} />
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#shade)" />
              </Svg>
              <T v="small" color="#FFFFFF" style={{ fontFamily: F.medium }}>
                {caption(i)}
              </T>
              <T v="tiny" color="#FFFFFF" tabular>
                {i + 1}/{photos.length}
              </T>
            </View>
            <Pressable onPress={() => setPage(Math.max(0, i - 1))} accessibilityLabel="Foto sebelumnya" style={[styles.nav, { left: 12 }]}>
              <IconBack size={18} />
            </Pressable>
            <Pressable onPress={() => setPage(Math.min(photos.length - 1, i + 1))} accessibilityLabel="Foto berikutnya" style={[styles.nav, { right: 12 }]}>
              <IconNext size={18} />
            </Pressable>
          </>
        ) : (
          <View style={styles.noPhoto}>
            <T v="textStrong" color={C.ink3}>
              Foto belum tersedia
            </T>
          </View>
        )}
        <Pressable onPress={back} accessibilityLabel="Kembali" style={[styles.back, { top: insets.top + 4 }]}>
          <IconBack />
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: S.xl, paddingTop: S.xl, paddingBottom: 28, gap: S.xl }}>
        <View style={{ gap: 4 }}>
          <T v="display" style={{ fontSize: 24 }}>
            {room.name}
          </T>
          <T v="text" color={C.ink3}>
            {roomLoc(db, room)}
          </T>
        </View>

        {room.status !== 'aktif' ? <Notice tone="warn">Ruangan sedang tidak aktif dan belum bisa dipinjam.</Notice> : null}

        <View style={styles.stats}>
          <Stat label="Kapasitas" value={`${room.capacity} orang`} />
          <Stat label="Jenis" value={roomKind(room)} sep />
          <Stat label="Kosong hari ini" value={`${free} slot`} sep />
        </View>

        {photos.length ? (
          <View style={{ gap: 10 }}>
            <T v="label">Galeri</T>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {photos.map((p, k) => (
                <Pressable key={`${p}-${k}`} onPress={() => setPage(k)} accessibilityLabel={caption(k)} style={styles.thumb}>
                  <RoomPhoto uri={p} variant="plain" style={StyleSheet.absoluteFill} />
                  {k === i ? <View style={styles.thumbOn} /> : null}
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <View style={{ gap: 10 }}>
          <T v="label">Fasilitas</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {room.facilities.map((f) => (
              <Text key={f} style={styles.fac}>
                {f}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </Screen>
  );
}

function Stat({ label, value, sep }: { label: string; value: string; sep?: boolean }) {
  return (
    <View style={[{ flex: 1, paddingVertical: 12, paddingHorizontal: 14, gap: 2 }, sep && { borderLeftWidth: 1, borderLeftColor: C.divider }]}>
      <T v="tiny" color={C.muted}>
        {label}
      </T>
      <T v="label">{value}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 280, backgroundColor: '#EFEAE8', overflow: 'hidden' },
  back: { position: 'absolute', left: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.94)', alignItems: 'center', justifyContent: 'center' },
  nav: { position: 'absolute', top: 120, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: S.xl, paddingTop: 40, paddingBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  noPhoto: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', backgroundColor: C.subtle, borderRadius: R.card },
  thumb: { width: 76, height: 60, borderRadius: 10, overflow: 'hidden' },
  thumbOn: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 10, borderWidth: 2, borderColor: C.brand },
  fac: { fontFamily: F.regular, fontSize: 13, color: C.ink2, backgroundColor: C.bg, paddingVertical: 7, paddingHorizontal: 12, borderRadius: 16, overflow: 'hidden' },
});
