// Menu bawah admin pusat/pimpinan
import { Redirect, Tabs } from 'expo-router';
import { IconChart, IconHome, IconUser } from '@/components/icons';

import { tabIcon, useTabOptions } from '@/components/tabs';
import { useStore } from '@/data/store';

export default function PimpinanTabs() {
  const { me } = useStore();
  const options = useTabOptions();
  if (!me || me.role !== 'pimpinan') return <Redirect href="/" />;
  return (
    <Tabs screenOptions={options}>
      <Tabs.Screen name="index" options={{ title: 'Beranda', tabBarIcon: tabIcon(IconHome) }} />
      <Tabs.Screen name="rekap" options={{ title: 'Rekap', tabBarIcon: tabIcon(IconChart) }} />
      <Tabs.Screen name="akun" options={{ title: 'Profil', tabBarIcon: tabIcon(IconUser) }} />
    </Tabs>
  );
}
