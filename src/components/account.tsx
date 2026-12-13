// Isi halaman profil semua role
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { UNITS } from '@/data/seed';
import { useMe, useStore } from '@/data/store';
import { C, R, S } from '@/theme';
import { kindOf, roleLine } from './shared';
import { useToast } from './toast';
import { Avatar, Button, Card, ConfirmSheet, Field, Screen, Sheet, Switch, T } from './ui';

export function AccountScreen() {
  const { db, logout, resetDemo, online, setPhone, setNotifyPrefs, setAdminUnit } = useStore();
  const me = useMe();
  const router = useRouter();
  const toast = useToast();
  const [ask, setAsk] = useState<'logout' | null>(null);
  const [unitOpen, setUnitOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [phoneErr, setPhoneErr] = useState<string | null>(null);

  const kind = kindOf(me);
  const peran = me.role === 'admin_gedung' ? 'Admin Gedung/Fakultas' : me.role === 'pimpinan' ? 'Admin Pusat/Pimpinan' : kind === 'mhs' ? 'Mahasiswa' : kind === 'dosen' ? 'Dosen/Pegawai' : 'Organisasi';
  const shortB = (ids: string[]) => ids.map((id) => db.buildings.find((b) => b.id === id)?.name.replace('Gedung ', '').replace('Telkom University ', '')).filter(Boolean).join(', ');

  const rows: [string, string][] = (
    me.role === 'peminjam'
      ? [
          kind === 'mhs' && me.idNumber ? ['NIM', me.idNumber] : null,
          kind === 'mhs' ? ['Program studi', me.unit] : null,
          kind === 'dosen' && me.unit ? ['Unit', me.unit] : null,
          ['Peran', peran],
          ['Email', me.email],
        ]
      : [
          ['Peran', peran],
          ['Wewenang', me.role === 'admin_gedung' ? 'Pengajuan tingkat gedung/fakultas' : 'Pengajuan tingkat universitas'],
          me.role === 'admin_gedung' ? null : ['Akses rekap', 'Semua gedung'],
          ['Email', me.email],
        ]
  ).filter((x): x is [string, string] => !!x);

  const emailOn = me.notifyEmail ?? true;
  const waOn = me.notifyWa ?? false;
  const setPrefs = async (email: boolean, wa: boolean) => {
    if (wa && !me.phone) {
      setDraft('');
      setPhoneErr(null);
      setPhoneOpen(true);
      return;
    }
    const r = await setNotifyPrefs({ email, wa });
    if (!r.ok) toast(r.error);
  };
  const channels: { key: string; label: string; sub: string; on: boolean; locked?: boolean; set?: (v: boolean) => void }[] = [
    { key: 'app', label: 'Aplikasi', sub: '', on: true, locked: true },
    { key: 'email', label: 'Email', sub: me.email, on: me.role === 'peminjam' ? emailOn && !waOn : true, locked: me.role !== 'peminjam', set: (v) => setPrefs(v, !v) },
    ...(me.role === 'peminjam' ? [{ key: 'wa', label: 'WhatsApp', sub: me.phone ?? 'Belum diisi', on: waOn, set: (v: boolean) => setPrefs(!v, v) }] : []),
  ];

  const savePhone = async () => {
    const r = await setPhone(draft);
    if (!r.ok) return setPhoneErr(r.error);
    setPhoneOpen(false);
    toast(draft.trim() ? 'Nomor WhatsApp disimpan' : 'Nomor WhatsApp dihapus');
  };

  return (
    <Screen tabScreen headerBg={C.surface} padded={false}>
      <View style={styles.top}>
        <Avatar name={me.name} size={56} brand />
        <View style={{ flex: 1, gap: 2 }}>
          <T v="h2">{me.name}</T>
          <T v="small" color={C.ink3}>
            {roleLine(me)}
          </T>
        </View>
      </View>

      <View style={{ padding: S.page, gap: 14 }}>
        <Card style={{ paddingHorizontal: S.lg, paddingVertical: 2 }}>
          {rows.map(([k, v], i) => (
            <View key={k} style={[styles.kv, i < rows.length - 1 && styles.sep]}>
              <T v="text" color={C.muted}>
                {k}
              </T>
              <T v="text" tabular style={[{ flex: 1, textAlign: 'right' }, Platform.OS === 'web' ? ({ wordBreak: 'break-all' } as object) : null]}>
                {v}
              </T>
            </View>
          ))}
        </Card>

        {me.role === 'admin_gedung' ? (
          <Pressable disabled={online} onPress={() => setUnitOpen(true)} style={({ pressed }) => [styles.action, pressed && { backgroundColor: '#FAFAFA' }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <T v="text">{me.unit}</T>
              <T v="small" color={C.muted}>
                {shortB(me.buildingIds ?? [])}
              </T>
            </View>
            {!online ? (
              <T v="smallStrong" color={C.brand}>
                Ubah
              </T>
            ) : null}
          </Pressable>
        ) : null}

        {me.role === 'peminjam' ? (
          <Pressable
            onPress={() => {
              setDraft(me.phone ?? '');
              setPhoneErr(null);
              setPhoneOpen(true);
            }}
            style={({ pressed }) => [styles.action, pressed && { backgroundColor: '#FAFAFA' }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <T v="text">Nomor WhatsApp</T>
              <T v="small" color={me.phone ? C.ink : C.faint} tabular>
                {me.phone ?? 'Belum diisi'}
              </T>
            </View>
            <T v="smallStrong" color={C.brand}>
              {me.phone ? 'Ubah' : 'Tambah'}
            </T>
          </Pressable>
        ) : null}

        <Card style={{ paddingHorizontal: S.lg, paddingVertical: 4 }}>
          <T v="smallStrong" color={C.ink2} style={{ paddingTop: 10, paddingBottom: 2 }}>
            Notifikasi
          </T>
          {channels.map((c, i) => (
            <View key={c.key} style={[styles.channel, i < channels.length - 1 && styles.sep]}>
              <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                <T v="text">{c.label}</T>
                {c.sub ? (
                  <T v="tiny" color={C.muted} numberOfLines={1}>
                    {c.sub}
                  </T>
                ) : null}
              </View>
              <Switch value={c.on} onChange={(v) => (c.locked ? undefined : c.set?.(v))} label={c.label} />
            </View>
          ))}
        </Card>

        <Pressable onPress={() => setAsk('logout')} style={({ pressed }) => [styles.logout, pressed && { backgroundColor: '#FAFAFA' }]}>
          <T v="label" color={C.brand}>
            Keluar
          </T>
        </Pressable>

        {!online ? (
          <Pressable
            onPress={() => {
              resetDemo();
              toast('Data contoh dipulihkan');
            }}
            style={{ alignSelf: 'center', padding: 6 }}>
            <T v="tiny" color="#8F8F8F" style={{ textDecorationLine: 'underline' }}>
              Reset data contoh
            </T>
          </Pressable>
        ) : null}
        <T v="tiny" color={C.faint} center>
          SI-RUANG 1.0
        </T>
      </View>

      <Sheet visible={phoneOpen} onClose={() => setPhoneOpen(false)} title="Nomor WhatsApp">
        <View style={{ gap: 14 }}>
          <Field
            label="Nomor"
            value={draft}
            onChangeText={(t) => {
              setDraft(t);
              setPhoneErr(null);
            }}
            keyboardType="phone-pad"
            placeholder="08xxxxxxxxxx"
            error={phoneErr}
          />
          <Button title="Simpan" onPress={savePhone} style={{ flex: 0 }} />
        </View>
      </Sheet>

      <ConfirmSheet
        visible={ask === 'logout'}
        title="Keluar?"
        confirmLabel="Keluar"
        onClose={() => setAsk(null)}
        onConfirm={async () => {
          setAsk(null);
          await logout();
          router.replace('/login');
        }}
      />
      <Sheet visible={unitOpen} onClose={() => setUnitOpen(false)} title="Unit yang dikelola">
        <ScrollView style={{ maxHeight: 540 }} showsVerticalScrollIndicator={false}>
          {UNITS.map((u) => {
            const on = me.unit === u.name;
            return (
              <Pressable
                key={u.id}
                onPress={async () => {
                  setUnitOpen(false);
                  const r = await setAdminUnit(u.id);
                  if (!r.ok) toast(r.error);
                }}
                style={({ pressed }) => [styles.unitRow, pressed && { backgroundColor: '#FAFAFA' }]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <T v="body">{u.name}</T>
                  <T v="tiny" color={C.muted} style={{ fontSize: 12.5 }}>
                    {shortB(u.codes.map((c) => c.toLowerCase()))}
                  </T>
                </View>
                <View style={[styles.radio, on && { borderWidth: 6, borderColor: C.brand }]} />
              </Pressable>
            );
          })}
        </ScrollView>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { backgroundColor: C.surface, paddingHorizontal: S.xl, paddingTop: 10, paddingBottom: S.xl, flexDirection: 'row', alignItems: 'center', gap: 14 },
  unitRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 8, paddingHorizontal: 2 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#CCCCCC' },
  channel: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 13 },
  sep: { borderBottomWidth: 1, borderBottomColor: C.line },
  action: { backgroundColor: C.surface, borderRadius: R.card, paddingHorizontal: S.lg, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', gap: 12 },
  logout: { height: 50, borderRadius: R.card, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
});
