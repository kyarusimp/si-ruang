// AG-04 Data ruangan (UC-11)
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { IconPlus, IconSearch } from '@/components/icons';
import { Badge, Button, PageHeader, Pill, RoomVisual, Screen, T } from '@/components/ui';
import { buildingOf } from '@/data/logic';
import { useMe, useStore } from '@/data/store';
import { C, F, R, S, STATUS } from '@/theme';

export default function DataRuangan() {
  const { db } = useStore();
  const me = useMe();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [building, setBuilding] = useState<string | null>(null);

  const managed = me.buildingIds ?? [];
  const list = db.rooms
    .filter((r) => managed.includes(r.buildingId))
    .filter((r) => !building || r.buildingId === building)
    .filter((r) => r.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));
  const chipLabel = (id: string) => {
    const b = db.buildings.find((x) => x.id === id);
    return b ? (/^KU/.test(b.code) ? b.code : b.name.replace('Gedung ', '')) : id;
  };

  return (
    <Screen
      tabScreen
      headerBg={C.surface}
      header={
        <PageHeader
          title="Data Ruangan"
          subtitle={`${list.length} ruangan`}
          right={<Button title="Tambah" icon={IconPlus} compact onPress={() => router.push('/ruang-form')} style={styles.add} />}>
          <View style={{ paddingHorizontal: S.xl }}>
            <View style={styles.search}>
              <IconSearch size={18} />
              <TextInput value={q} onChangeText={setQ} placeholder="Cari kode ruangan" placeholderTextColor={C.faint} style={styles.input} accessibilityLabel="Cari ruangan" />
            </View>
          </View>
          {managed.length > 1 ? (
            <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: S.xl }}>
              <Pill strong label="Semua" on={building == null} onPress={() => setBuilding(null)} />
              {managed.map((id) => (
                <Pill strong key={id} label={chipLabel(id)} on={building === id} onPress={() => setBuilding(id)} />
              ))}
            </View>
          ) : null}
        </PageHeader>
      }
      contentStyle={{ paddingTop: 14, gap: 8 }}>
      {list.map((r) => {
        const active = r.status === 'aktif';
        const st = active ? STATUS.disetujui : STATUS.dibatalkan;
        return (
          <Pressable
            key={r.id}
            onPress={() => router.push({ pathname: '/ruang-form', params: { id: r.id } })}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: '#FAFAFA', transform: [{ scale: 0.99 }] }]}>
            <RoomVisual room={r} dim={!active} style={{ width: 54, height: 54, borderRadius: 10 }} />
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <T v="label">{r.name}</T>
              <T v="small" color={C.ink3}>
                {buildingOf(db, r)?.name} · Lt. {r.floor} · {r.capacity} orang
              </T>
              <T v="small" color={active ? C.ink3 : C.warn} style={{ fontSize: 12.5 }}>
                {active ? r.facilities.join(', ') : r.note || 'Tidak aktif'}
              </T>
            </View>
            <View style={{ alignSelf: 'center' }}>
              <Badge label={active ? 'Aktif' : 'Tidak Aktif'} fg={st.fg} bg={st.bg} />
            </View>
          </Pressable>
        );
      })}
      {!list.length ? (
        <T v="text" color={C.ink3} center style={{ paddingVertical: 36 }}>
          Tidak ada ruangan
        </T>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  add: { minHeight: 40, height: 40, paddingLeft: 10, paddingRight: 14, gap: 6 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 12, borderRadius: 22, borderWidth: 1, borderColor: C.lineStrong, backgroundColor: C.surface },
  input: { flex: 1, fontFamily: F.regular, fontSize: 14, color: C.ink, ...({ outlineStyle: 'none' } as object) },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: R.card, paddingVertical: 10, paddingLeft: 10, paddingRight: 12 },
});
