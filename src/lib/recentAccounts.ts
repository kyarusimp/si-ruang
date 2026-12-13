// Akun yang pernah login di perangkat ini (akses cepat)
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Role } from '@/data/types';

export type RecentAccount = { email: string; name: string; role: Role };

const KEY = 'siruang:akun-terakhir';
const MAX = 5;
// alamat lama yang sudah dipindah atau dihapus
const USANG = /^(admin\.[a-z]+@telkomuniversity\.ac\.id|kesya\.tesalonika@student\.telkomuniversity\.ac\.id|iwan\.abadi@telkomuniversity\.ac\.id)$/i;

export async function readRecentAccounts(): Promise<RecentAccount[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as RecentAccount[]) : [];
    return Array.isArray(list) ? list.filter((a) => a && typeof a.email === 'string' && !USANG.test(a.email)) : [];
  } catch {
    return [];
  }
}

export async function rememberAccount(a: RecentAccount) {
  const list = (await readRecentAccounts()).filter((x) => x.email.toLowerCase() !== a.email.toLowerCase());
  await AsyncStorage.setItem(KEY, JSON.stringify([a, ...list].slice(0, MAX))).catch(() => {});
}
