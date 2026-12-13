// PM-01 Login (UC-01)
import { Redirect, useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, type TextInputInstance, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/brand';
import { Button, Field, Screen, Sheet, T } from '@/components/ui';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/data/seed';
import { useStore } from '@/data/store';
import type { Role } from '@/data/types';
import { readRecentAccounts, rememberAccount, type RecentAccount } from '@/lib/recentAccounts';
import { C, R, S } from '@/theme';

const ROLE_LABEL: Record<Role, string> = { peminjam: 'Peminjam', admin_gedung: 'Admin Gedung/Fakultas', pimpinan: 'Admin Pusat/Pimpinan' };

export default function Login() {
  const { me, login } = useStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quick, setQuick] = useState(false);
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<RecentAccount[]>([]);
  const passwordRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    readRecentAccounts().then((list) => {
      setRecent(list);
      if (list[0]) setEmail((cur) => cur || list[0].email);
    });
  }, []);

  if (me) return <Redirect href="/" />;

  const submit = async (e = email, p = password) => {
    if (!e.trim() || !p) {
      setError('Isi email dan password.');
      return;
    }
    setBusy(true);
    const r = await login(e, p);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    await rememberAccount({ email: r.value.email, name: r.value.name, role: r.value.role });
    router.replace('/');
  };

  const demo = DEMO_ACCOUNTS.filter((a) => !recent.some((r) => r.email.toLowerCase() === a.email.toLowerCase()));
  const demoGroups = [...new Set(demo.map((a) => a.group))].map((head) => ({ head, items: demo.filter((a) => a.group === head) }));

  const isDemo = (address: string) => DEMO_ACCOUNTS.some((a) => a.email.toLowerCase() === address.toLowerCase());

  // akun contoh langsung masuk; akun lain cukup isi email lalu ketik password
  const pickAccount = (address: string) => {
    setEmail(address);
    setError(null);
    setQuick(false);
    if (isDemo(address)) {
      setPassword(DEMO_PASSWORD);
      submit(address, DEMO_PASSWORD);
      return;
    }
    setPassword('');
    setTimeout(() => passwordRef.current?.focus(), 250);
  };

  return (
    <Screen bg={C.surface} noTopInset lightStatus padded={false} contentStyle={{ flexGrow: 1, paddingBottom: 0 }}>
      <View style={[styles.hero, { paddingTop: insets.top + 14 }]}>
        <BrandMark />
        <View style={{ gap: 6 }}>
          <T v="display" color="#FFFFFF" style={{ fontSize: 30, lineHeight: 33 }}>
            Peminjaman Ruangan
          </T>
          <T v="text" color={C.brandTint}>
            Telkom University
          </T>
        </View>
      </View>

      <View style={[styles.panel, { paddingBottom: Math.max(insets.bottom, 34) }]}>
        <T v="title" style={{ fontSize: 20 }}>
          Masuk
        </T>
        <Field
          label="Email"
          placeholder="nama@student.telkomuniversity.ac.id"
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            setError(null);
          }}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="username"
          error={error ? ' ' : null}
        />
        <Field
          label="Password"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            setError(null);
          }}
          inputRef={passwordRef}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={() => submit()}
          error={error}
          right={
            <Pressable onPress={() => setShow((s) => !s)} hitSlop={10}>
              <T v="smallStrong" color={C.brand}>
                {show ? 'Sembunyikan' : 'Tampilkan'}
              </T>
            </Pressable>
          }
        />
        <Pressable onPress={() => router.push({ pathname: '/lupa', params: { email } })} hitSlop={8} style={{ alignSelf: 'flex-start' }}>
          <T v="smallStrong" color={C.brand}>
            Lupa password?
          </T>
        </Pressable>

        <View style={{ gap: 6, marginTop: 'auto', paddingTop: S.xl }}>
          <Button title="Masuk" onPress={() => submit()} loading={busy} style={{ flex: 0, minHeight: 52 }} />
          <Pressable onPress={() => setQuick(true)} style={({ pressed }) => [styles.quickBtn, pressed && { backgroundColor: C.sunken }]}>
            <T v="textStrong" color={C.ink2}>
              Akses cepat
            </T>
          </Pressable>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, paddingTop: 2 }}>
            <T v="small" color={C.ink3}>
              Belum punya akun?
            </T>
            <Pressable onPress={() => router.push('/daftar')} hitSlop={8} accessibilityRole="link">
              <T v="smallStrong" color={C.brand}>
                Daftar
              </T>
            </Pressable>
          </View>
        </View>
      </View>

      <Sheet visible={quick} onClose={() => setQuick(false)} title="Masuk sebagai">
        <ScrollView showsVerticalScrollIndicator={false}>
          {recent.length ? (
            <View>
              <T v="tinyStrong" color="#8F8F8F" style={{ paddingTop: 14, paddingBottom: 4 }}>
                Pernah masuk di perangkat ini
              </T>
              {recent.map((a) => (
                <QuickRow key={a.email} title={a.name} sub={`${ROLE_LABEL[a.role]} · ${a.email}`} onPress={() => pickAccount(a.email)} />
              ))}
            </View>
          ) : null}
          <T v="tiny" color={C.muted} style={{ paddingTop: 14 }}>
            Akun admin contoh, langsung masuk tanpa daftar. Password: {DEMO_PASSWORD}
          </T>
          {demoGroups.map((g) => (
            <View key={g.head}>
              <T v="tinyStrong" color="#8F8F8F" style={{ paddingTop: 14, paddingBottom: 4 }}>
                {g.head}
              </T>
              {g.items.map((a) => (
                <QuickRow key={a.email} title={a.label} sub={a.sub} onPress={() => pickAccount(a.email)} />
              ))}
            </View>
          ))}
        </ScrollView>
      </Sheet>
    </Screen>
  );
}

function QuickRow({ title, sub, onPress }: { title: string; sub: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.quickRow, pressed && { backgroundColor: '#FAFAFA' }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <T v="body">{title}</T>
        <T v="tiny" color={C.muted} style={{ fontSize: 12.5 }} numberOfLines={1}>
          {sub}
        </T>
      </View>
      <ChevronRight size={16} color={C.faint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { height: 300, backgroundColor: C.brand, paddingHorizontal: S.xxl, paddingBottom: 52, justifyContent: 'space-between' },
  panel: { flexGrow: 1, marginTop: -24, backgroundColor: C.surface, borderTopLeftRadius: R.sheet, borderTopRightRadius: R.sheet, paddingHorizontal: S.xxl, paddingTop: 26, gap: S.lg },
  quickBtn: { height: 44, borderRadius: R.button, alignItems: 'center', justifyContent: 'center' },
  quickRow: { flexDirection: 'row', alignItems: 'center', minHeight: 54, borderBottomWidth: 1, borderBottomColor: C.line, gap: 12, paddingVertical: 6 },
});
