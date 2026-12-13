// Arahkan ke beranda sesuai role
import { Redirect } from 'expo-router';

import { useStore } from '@/data/store';

export default function Index() {
  const { me } = useStore();
  if (!me) return <Redirect href="/login" />;
  if (me.role === 'admin_gedung') return <Redirect href="/admin" />;
  if (me.role === 'pimpinan') return <Redirect href="/pimpinan" />;
  return <Redirect href="/beranda" />;
}
