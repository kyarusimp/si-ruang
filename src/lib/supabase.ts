// Koneksi Supabase
import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { File } from 'expo-file-system';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const REMOTE = !!(url && key);

export const supabase: SupabaseClient | null = REMOTE
  ? createClient(url!, key!, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export function sb() {
  if (!supabase) throw new Error('Supabase belum diatur.');
  return supabase;
}

export async function readLocalFile(uri: string): Promise<ArrayBuffer> {
  if (Platform.OS === 'web' || uri.startsWith('blob:') || uri.startsWith('data:')) {
    return (await fetch(uri)).arrayBuffer();
  }
  return new File(uri).arrayBuffer();
}

export function friendly(e: unknown): string {
  const msg = typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e);
  if (/Invalid login credentials/i.test(msg)) return 'Email atau password salah.';
  if (/Email not confirmed/i.test(msg)) return 'Email belum diverifikasi. Buka tautan verifikasi di emailmu dulu.';
  if (/already registered|already been registered/i.test(msg)) return 'Email ini sudah terdaftar. Silakan masuk.';
  if (/Password should be at least/i.test(msg)) return 'Password minimal 8 karakter.';
  if (/Ruangan_namaRuangan_unik/i.test(msg)) return 'Kode ruangan sudah dipakai.';
  if (/nomorInduk|Peminjam_nomorInduk_key/i.test(msg)) return 'NIM/NIP ini sudah terdaftar.';
  if (/duplicate key/i.test(msg)) return 'Data yang sama sudah ada.';
  if (/row-level security/i.test(msg)) return 'Kamu tidak punya akses untuk aksi ini.';
  if (/Network request failed|Failed to fetch/i.test(msg)) return 'Tidak ada koneksi internet. Coba lagi.';
  if (/Database error saving new user/i.test(msg)) return 'Pendaftaran ditolak. Pastikan memakai email kampus Telkom University dan NIM/NIP belum pernah didaftarkan.';
  return msg;
}
