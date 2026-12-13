// AG-05 Tambah / ubah ruangan (UC-11)
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { IconCamera, IconClose } from '@/components/icons';
import { useToast } from '@/components/toast';
import { Button, Card, ConfirmSheet, Field, Notice, Pill, RoomPhoto, Screen, Switch, T, TextLink, TopBar, useBack } from '@/components/ui';
import { isActive, roomById } from '@/data/logic';
import { useMe, useStore } from '@/data/store';
import { persistFile } from '@/lib/files';
import { todayISO } from '@/lib/time';
import { C, R, S } from '@/theme';

const FACILITIES = ['Proyektor', 'AC', 'Papan tulis', 'Sound system', 'Mikrofon', 'Komputer'];
const MAX_PHOTOS = 6;

export default function RuangForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { db, saveRoom, deleteRoom } = useStore();
  const me = useMe();
  const back = useBack();
  const toast = useToast();
  const existing = id ? roomById(db, id) : undefined;
  const managed = me.buildingIds ?? [];

  const [name, setName] = useState(existing?.name ?? '');
  const [buildingId, setBuildingId] = useState(existing?.buildingId ?? managed[0] ?? 'ku3');
  const [floor, setFloor] = useState(existing ? String(existing.floor) : '1');
  const [capacity, setCapacity] = useState(existing ? String(existing.capacity) : '40');
  const [facilities, setFacilities] = useState<string[]>(existing?.facilities ?? []);
  const [active, setActive] = useState((existing?.status ?? 'aktif') === 'aktif');
  const [photos, setPhotos] = useState<string[]>(existing?.photos ?? []);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [capError, setCapError] = useState(false);
  const [floorError, setFloorError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<'delete' | 'nodelete' | null>(null);

  const building = db.buildings.find((x) => x.id === buildingId);
  const allFacilities = [...new Set([...FACILITIES, ...facilities])];
  const toggle = (f: string) => setFacilities((xs) => (xs.includes(f) ? xs.filter((x) => x !== f) : [...xs, f]));
  const hasUpcoming = !!existing && db.bookings.some((b) => b.roomId === existing.id && isActive(b) && b.date >= todayISO());

  const addPhoto = async () => {
    const camera = Platform.OS !== 'web';
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError('Izinkan akses kamera untuk memotret ruangan.');
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [4, 3] };
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled) return;
    const a = res.assets[0];
    const uri = await persistFile(a.uri, a.fileName ?? `foto-${Date.now()}.jpg`);
    setPhotos((p) => [...p, uri].slice(0, MAX_PHOTOS));
  };

  const save = async () => {
    const code = name.trim();
    const badKU = /^KU/.test(building?.code ?? '') && !new RegExp(`^${building?.code}\\.\\d{2}\\.\\d{2}$`).test(code);
    const taken = db.rooms.some((r) => r.id !== existing?.id && r.name.toLowerCase() === code.toLowerCase());
    const codeMsg = !code ? 'Kode ruangan wajib diisi' : taken ? 'Kode ruangan sudah dipakai' : badKU ? `Format kode: ${building?.code}.LL.NN` : null;
    const capBad = !(Number(capacity) > 0);
    const floorBad = !(Number(floor) > 0);
    setCodeError(codeMsg);
    setCapError(capBad);
    setFloorError(floorBad);
    if (codeMsg || capBad || floorBad) return;
    setBusy(true);
    setError(null);
    const r = await saveRoom({
      id: existing?.id,
      name: code,
      buildingId,
      floor: Number(floor),
      capacity: Number(capacity),
      facilities,
      status: active ? 'aktif' : 'perbaikan',
      photos,
      type: existing?.type ?? 'Ruang kelas',
      univ: existing?.univ,
      note: active ? undefined : existing?.note,
    });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast('Data ruangan berhasil disimpan');
    back();
  };

  const remove = async () => {
    setAsk(null);
    const r = await deleteRoom(existing!.id);
    if (!r.ok) return setError(r.error);
    toast('Ruangan berhasil dihapus');
    back();
  };

  return (
    <Screen
      headerBg={C.surface}
      header={
        <TopBar
          title={existing ? 'Ubah Ruangan' : 'Tambah Ruangan'}
          right={
            existing ? (
              <View style={{ paddingHorizontal: 12 }}>
                <TextLink title="Hapus" onPress={() => setAsk(hasUpcoming ? 'nodelete' : 'delete')} />
              </View>
            ) : undefined
          }
        />
      }
      contentStyle={{ paddingTop: 14, gap: 12 }}
      footer={
        <>
          <Button title="Batal" variant="secondary" onPress={back} width={110} />
          <Button title="Simpan" onPress={save} loading={busy} />
        </>
      }>
      <Card style={{ padding: S.lg, gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <T v="textStrong">Foto ruangan</T>
          <T v="tiny" color={C.ink3}>
            {photos.length} foto
          </T>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {photos.length < MAX_PHOTOS ? (
            <Pressable onPress={addPhoto} style={({ pressed }) => [styles.add, pressed && { backgroundColor: C.sunken }]}>
              <IconCamera />
              <T v="tinyStrong" color={C.ink2}>
                Kamera
              </T>
            </Pressable>
          ) : null}
          {photos.map((p, i) => (
            <View key={`${p}-${i}`} style={styles.photo}>
              <RoomPhoto uri={p} variant="plain" style={StyleSheet.absoluteFill} />
              <Pressable onPress={() => setPhotos((xs) => xs.filter((_, k) => k !== i))} style={styles.removePhoto} accessibilityLabel="Hapus foto">
                <IconClose size={12} color="#FFFFFF" strokeWidth={2.4} />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      </Card>

      <Card style={{ padding: S.lg, gap: 14 }}>
        <Field
          label="Kode ruangan"
          value={name}
          onChangeText={(t) => {
            setName(/^KU/.test(building?.code ?? '') ? t.toUpperCase() : t);
            setCodeError(null);
          }}
          placeholder="Contoh: KU3.05.02"
          error={codeError}
        />
        <View style={{ gap: 6 }}>
          <T v="smallStrong" color={C.ink2}>
            Gedung
          </T>
          {managed.length > 1 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {managed.map((b) => {
                const x = db.buildings.find((y) => y.id === b);
                return (
                  <Pill
                    key={b}
                    label={x ? (/^KU/.test(x.code) ? `${x.code} · ${x.name}` : x.name) : b}
                    on={buildingId === b}
                    onPress={() => {
                      setBuildingId(b);
                      setCodeError(null);
                    }}
                  />
                );
              })}
            </View>
          ) : (
            <View style={styles.static}>
              <T v="text" color={C.ink3}>
                {building?.name}
              </T>
            </View>
          )}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Field
            label="Lantai"
            value={floor}
            onChangeText={(t) => {
              setFloor(t.replace(/\D/g, ''));
              setFloorError(false);
            }}
            keyboardType="number-pad"
            style={{ flex: 1 }}
            maxLength={2}
            error={floorError ? 'Lantai wajib diisi' : null}
          />
          <Field
            label="Kapasitas"
            value={capacity}
            onChangeText={(t) => {
              setCapacity(t.replace(/\D/g, ''));
              setCapError(false);
            }}
            keyboardType="number-pad"
            style={{ flex: 1 }}
            maxLength={5}
            error={capError ? 'Kapasitas harus lebih dari 0' : null}
          />
        </View>
      </Card>

      <Card style={{ padding: S.lg, gap: 10 }}>
        <T v="textStrong">Fasilitas</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {allFacilities.map((f) => (
            <Pill key={f} label={f} on={facilities.includes(f)} onPress={() => toggle(f)} />
          ))}
        </View>
      </Card>

      <Card style={{ padding: S.lg, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ gap: 2 }}>
            <T v="textStrong">Status ruangan</T>
            <T v="small" color={C.ink3}>
              {active ? 'Aktif' : 'Tidak aktif'}
            </T>
          </View>
          <Switch big value={active} onChange={setActive} label="Ruangan aktif" />
        </View>
        {!active ? (
          <T v="small" color={C.warn}>
            Tidak tampil di jadwal peminjam
          </T>
        ) : null}
      </Card>

      {error ? <Notice tone="bad">{error}</Notice> : null}

      <ConfirmSheet
        visible={ask === 'delete'}
        title="Hapus ruangan?"
        body={`${existing?.name ?? 'Ruangan ini'} akan dihapus permanen.`}
        confirmLabel="Ya, Hapus"
        onConfirm={remove}
        onClose={() => setAsk(null)}
      />
      <ConfirmSheet
        visible={ask === 'nodelete'}
        title="Ruangan tidak dapat dihapus"
        body={`Masih ada pengajuan aktif di ${existing?.name ?? 'ruangan ini'}.`}
        confirmLabel="Jadikan Tidak Aktif"
        cancelLabel="Tutup"
        dark
        onConfirm={() => {
          setAsk(null);
          setActive(false);
        }}
        onClose={() => setAsk(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  add: { width: 84, height: 84, borderRadius: R.input, borderWidth: 1, borderStyle: 'dashed', borderColor: C.dashed, backgroundColor: '#FAFAFA', alignItems: 'center', justifyContent: 'center', gap: 6 },
  photo: { width: 84, height: 84, borderRadius: R.input, overflow: 'hidden' },
  removePhoto: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  static: { height: 46, borderRadius: R.input, backgroundColor: C.bg, paddingHorizontal: 12, justifyContent: 'center' },
});
