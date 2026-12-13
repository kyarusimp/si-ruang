// Daftar akun peminjam
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconCheck } from '@/components/icons';
import { Button, Field, Screen, T, TopBar } from '@/components/ui';
import { useStore } from '@/data/store';
import { C, F, R, S } from '@/theme';

export default function Daftar() {
  const { register } = useStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ email?: string }>();
  const [f, setF] = useState({ name: '', email: params.email ?? '', idNumber: '', unit: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const mail = f.email.trim().toLowerCase();
  const staff = !!mail && !mail.includes('@student.');
  const admin = /@admin(gedung|pusat)\.telkomuniversity\.ac\.id$/.test(mail);
  const terdeteksi = admin
    ? 'Email admin tidak perlu daftar. Langsung masuk di halaman Masuk.'
    : /@student\.telkomuniversity\.ac\.id$/.test(mail)
      ? 'Terdaftar sebagai Mahasiswa.'
      : /@telkomuniversity\.ac\.id$/.test(mail)
        ? 'Terdaftar sebagai Dosen/Pegawai.'
        : 'Pakai @student.telkomuniversity.ac.id (mahasiswa) atau @telkomuniversity.ac.id (dosen/pegawai).';
  const set = (k: keyof typeof f) => (t: string) => {
    setF((x) => ({ ...x, [k]: t }));
    setError(null);
  };

  const submit = async () => {
    setBusy(true);
    const r = await register(f);
    setBusy(false);
    if (!r.ok) setError(r.error);
    else if (r.value === 'cek-email') setSent(true);
    else router.replace('/');
  };

  const body = { flexGrow: 1, paddingHorizontal: S.xxl, paddingTop: S.sm, paddingBottom: Math.max(insets.bottom, 34), gap: S.lg };

  if (sent) {
    return (
      <Screen bg={C.surface} header={<TopBar flat />} contentStyle={body}>
        <View style={{ width: 52, height: 52, borderRadius: R.card, backgroundColor: C.okSoft, alignItems: 'center', justifyContent: 'center' }}>
          <IconCheck size={26} color={C.ok} />
        </View>
        <T v="display" style={{ fontSize: 24 }}>
          Cek email kamu
        </T>
        <T v="text" color={C.ink2} style={{ lineHeight: 21 }}>
          Tautan verifikasi dikirim ke <T v="text" style={{ fontFamily: F.semibold }}>{f.email.trim().toLowerCase()}</T>. Buka tautan itu, lalu masuk dengan
          email dan password yang baru kamu buat.
        </T>
        <Button title="Ke halaman masuk" onPress={() => router.replace('/login')} style={{ flex: 0, minHeight: 52, marginTop: 'auto' }} />
      </Screen>
    );
  }

  return (
    <Screen bg={C.surface} header={<TopBar flat />} contentStyle={body}>
      <View style={{ gap: 6 }}>
        <T v="display" style={{ fontSize: 24 }}>
          Buat akun
        </T>
        <T v="text" color={C.ink3}>
          Khusus mahasiswa dan dosen/pegawai Telkom University. Admin tidak perlu daftar, langsung masuk.
        </T>
      </View>
      <Field label="Nama lengkap" value={f.name} onChangeText={set('name')} autoComplete="name" placeholder="Nama sesuai data kampus" />
      <Field
        label="Email kampus"
        value={f.email}
        onChangeText={set('email')}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        placeholder="nama@student.telkomuniversity.ac.id"
        hint={terdeteksi}
      />
      <Field label={staff ? 'NIP' : 'NIM'} value={f.idNumber} onChangeText={(t) => set('idNumber')(t.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={15} />
      <Field label={staff ? 'Unit kerja' : 'Program studi'} value={f.unit} onChangeText={set('unit')} placeholder={staff ? 'Fakultas Informatika' : 'S1 Informatika'} />
      <Field
        label="Password"
        value={f.password}
        onChangeText={set('password')}
        secureTextEntry={!show}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="newPassword"
        hint="Minimal 8 karakter."
        error={error}
        right={
          <Pressable onPress={() => setShow((s) => !s)} hitSlop={10}>
            <T v="smallStrong" color={C.brand}>
              {show ? 'Sembunyikan' : 'Tampilkan'}
            </T>
          </Pressable>
        }
      />
      <Button title="Daftar" onPress={submit} loading={busy} style={{ flex: 0, minHeight: 52, marginTop: 'auto' }} />
    </Screen>
  );
}
