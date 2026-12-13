// PM-08 Peminjaman saya (UC-06)
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { BookingCard } from '@/components/shared';
import { PageHeader, Screen, T, UnderlineTabs } from '@/components/ui';
import { isActive } from '@/data/logic';
import { useMe, useStore } from '@/data/store';
import { todayISO } from '@/lib/time';
import { useNow } from '@/lib/useNow';
import { C, S } from '@/theme';

type Tab = 'berjalan' | 'riwayat';

export default function Pengajuan() {
  const { db } = useStore();
  const me = useMe();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(params.tab ?? 'berjalan');
  const [seenParam, setSeenParam] = useState(params.tab);
  if (params.tab !== seenParam) {
    setSeenParam(params.tab);
    if (params.tab) setTab(params.tab);
  }
  const today = todayISO(useNow());

  const mine = db.bookings.filter((b) => b.userId === me.id);
  const running = mine.filter((b) => isActive(b) && b.date >= today).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
  const history = mine.filter((b) => !(isActive(b) && b.date >= today)).sort((a, b) => b.date.localeCompare(a.date) || b.start - a.start);
  const list = tab === 'berjalan' ? running : history;

  return (
    <Screen
      tabScreen
      headerBg="#FFFFFF"
      header={
        <PageHeader title="Peminjaman Saya" flush gap={8}>
          <View style={{ paddingHorizontal: S.xl }}>
            <UnderlineTabs
              value={tab}
              onChange={setTab}
              options={[
                { value: 'berjalan', label: `Berjalan · ${running.length}` },
                { value: 'riwayat', label: `Riwayat · ${history.length}` },
              ]}
            />
          </View>
        </PageHeader>
      }
      contentStyle={{ paddingTop: 14, gap: 10 }}>
      {list.map((b) => (
        <BookingCard key={b.id} db={db} b={b} withNumber onPress={() => router.push({ pathname: '/detail/[id]', params: { id: b.id } })} />
      ))}
      {!list.length ? (
        <T v="text" color={C.ink3} center style={{ paddingVertical: 40 }}>
          {tab === 'berjalan' ? 'Belum ada peminjaman berjalan' : 'Belum ada riwayat peminjaman'}
        </T>
      ) : null}
    </Screen>
  );
}
