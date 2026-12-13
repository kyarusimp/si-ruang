// Menu bawah peminjam
import { Redirect, Tabs } from 'expo-router';
import { IconCalendar, IconDoc, IconHome, IconUser } from '@/components/icons';

import { tabIcon, useTabOptions } from '@/components/tabs';
import { useStore } from '@/data/store';

export default function PeminjamTabs() {
  const { me } = useStore();
  const options = useTabOptions();
  if (!me || me.role !== 'peminjam') return <Redirect href="/" />;
  return (
    <Tabs screenOptions={options}>
      <Tabs.Screen name="beranda" options={{ title: 'Beranda', tabBarIcon: tabIcon(IconHome) }} />
      <Tabs.Screen name="jadwal" options={{ title: 'Jadwal', tabBarIcon: tabIcon(IconCalendar) }} />
      <Tabs.Screen name="pengajuan" options={{ title: 'Peminjaman', tabBarIcon: tabIcon(IconDoc) }} />
      <Tabs.Screen name="akun" options={{ title: 'Profil', tabBarIcon: tabIcon(IconUser) }} />
    </Tabs>
  );
}
