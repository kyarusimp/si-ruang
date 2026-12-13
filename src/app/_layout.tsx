// Layout utama aplikasi
import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
  useFonts,
} from '@expo-google-fonts/instrument-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { SafeAreaInsetsContext, type EdgeInsets } from 'react-native-safe-area-context';

import { ToastProvider } from '@/components/toast';
import { StoreProvider, useStore } from '@/data/store';
import { C } from '@/theme';

SplashScreen.preventAutoHideAsync();

const PROTOTYPE_INSETS: EdgeInsets | undefined = Platform.OS === 'web' && typeof window !== 'undefined' ? (window as { __SR_INSETS?: EdgeInsets }).__SR_INSETS : undefined;

function Insets({ children }: { children: ReactNode }) {
  if (!PROTOTYPE_INSETS) return children;
  return <SafeAreaInsetsContext.Provider value={PROTOTYPE_INSETS}>{children}</SafeAreaInsetsContext.Provider>;
}

function Root() {
  const { ready } = useStore();
  const [fontsLoaded] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
  });
  const done = ready && fontsLoaded;

  useEffect(() => {
    if (done) SplashScreen.hideAsync();
  }, [done]);

  if (!done) return null;

  return (
    <ToastProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
        <Stack.Screen name="(peminjam)" options={{ animation: 'fade' }} />
        <Stack.Screen name="admin" options={{ animation: 'fade' }} />
        <Stack.Screen name="pimpinan" options={{ animation: 'fade' }} />
        <Stack.Screen name="berhasil/[id]" options={{ gestureEnabled: false, animation: 'fade' }} />
      </Stack>
    </ToastProvider>
  );
}

export default function RootLayout() {
  return (
    <Insets>
      <StoreProvider>
        <Root />
      </StoreProvider>
    </Insets>
  );
}
