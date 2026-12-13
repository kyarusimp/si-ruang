// Menu bawah admin gedung/fakultas
import { Redirect, Tabs } from 'expo-router';
import { IconBuilding, IconHome, IconInbox, IconUser } from '@/components/icons';

import { tabIcon, useTabOptions } from '@/components/tabs';
import { reviewQueue } from '@/data/logic';
import { useStore } from '@/data/store';
import { todayISO } from '@/lib/time';

export default function AdminTabs() {
  const { me, db } = useStore();
  const options = useTabOptions();
  if (!me || me.role !== 'admin_gedung') return <Redirect href="/" />;
  const today = todayISO();
  const pending = reviewQueue(db, me).filter((b) => b.status === 'menunggu' && b.date >= today).length;
  return (
    <Tabs screenOptions={options}>
      <Tabs.Screen name="index" options={{ title: 'Beranda', tabBarIcon: tabIcon(IconHome) }} />
      <Tabs.Screen name="antrean" options={{ title: 'Persetujuan', tabBarIcon: tabIcon(IconInbox), tabBarBadge: pending || undefined }} />
      <Tabs.Screen name="ruangan" options={{ title: 'Data Ruangan', tabBarIcon: tabIcon(IconBuilding) }} />
      <Tabs.Screen name="akun" options={{ title: 'Profil', tabBarIcon: tabIcon(IconUser) }} />
    </Tabs>
  );
}
