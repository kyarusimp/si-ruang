// Lupa password
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconCheck } from '@/components/icons';
import { Button, Field, Screen, T, TopBar } from '@/components/ui';
import { useStore } from '@/data/store';
import { C, F, R, S } from '@/theme';

export default function LupaPassword() {
  const { resetPassword } = useStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true);
    const r = await resetPassword(email);
    setBusy(false);
    if (r.ok) setSent(true);
    else setError(r.error);
  };

  return (
    <Screen
      bg={C.surface}
      header={<TopBar flat />}
      contentStyle={{ flexGrow: 1, paddingHorizontal: S.xxl, paddingTop: S.sm, paddingBottom: Math.max(insets.bottom, 34), gap: S.lg }}>
      {sent ? (
        <>
          <View style={{ width: 52, height: 52, borderRadius: R.card, backgroundColor: C.okSoft, alignItems: 'center', justifyContent: 'center' }}>
            <IconCheck size={26} color={C.ok} />
          </View>
          <T v="display" style={{ fontSize: 24 }}>
            Cek email kamu
          </T>
          <T v="text" color={C.ink2} style={{ lineHeight: 21 }}>
            Tautan reset dikirim ke <T v="text" style={{ fontFamily: F.semibold }}>{email.trim().toLowerCase()}</T>.
          </T>
          <Button title="Kembali" onPress={() => router.back()} style={{ flex: 0, minHeight: 52, marginTop: 'auto' }} />
        </>
      ) : (
        <>
          <View style={{ gap: 6 }}>
            <T v="display" style={{ fontSize: 24 }}>
              Lupa password
            </T>
            <T v="text" color={C.ink3}>
              Tautan reset dikirim ke email kampusmu.
            </T>
          </View>
          <Field
            label="Email"
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              setError(null);
            }}
            autoCapitalize="none"
            keyboardType="email-address"
            error={error}
          />
          <Button title="Kirim tautan" onPress={send} loading={busy} style={{ flex: 0, minHeight: 52, marginTop: 'auto' }} />
        </>
      )}
    </Screen>
  );
}
