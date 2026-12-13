// AG-06 Daftar persetujuan (UC-08)
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ReviewCard } from '@/components/shared';
import { PageHeader, Screen, T, UnderlineTabs } from '@/components/ui';
import { reviewQueue } from '@/data/logic';
import { useMe, useStore } from '@/data/store';
import type { BookingStatus } from '@/data/types';
import { todayISO } from '@/lib/time';
import { C, S } from '@/theme';
import { useNow } from '@/lib/useNow';

type Tab = Extract<BookingStatus, 'menunggu' | 'disetujui' | 'ditolak'>;

export default function Persetujuan() {
  const { db } = useStore();
  const me = useMe();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('menunggu');
  const now = useNow();
  const today = todayISO(now);
  const all = reviewQueue(db, me);
  const pending = all
    .filter((b) => b.status === 'menunggu' && b.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start || a.createdAt - b.createdAt);
  const list =
    tab === 'menunggu'
      ? pending
      : all
          .filter((b) => b.status === tab && b.reviewedAt)
          .sort((a, b) => (b.reviewedAt ?? 0) - (a.reviewedAt ?? 0))
          .slice(0, 20);

  return (
    <Screen
      tabScreen
      headerBg="#FFFFFF"
      header={
        <PageHeader title="Persetujuan" flush gap={8}>
          <View style={{ paddingHorizontal: S.xl }}>
            <UnderlineTabs
              value={tab}
              onChange={setTab}
              options={[
                { value: 'menunggu', label: `Menunggu · ${pending.length}` },
                { value: 'disetujui', label: 'Disetujui' },
                { value: 'ditolak', label: 'Ditolak' },
              ]}
            />
          </View>
        </PageHeader>
      }
      contentStyle={{ paddingTop: 14, gap: 8 }}>
      {list.map((b) => (
        <ReviewCard key={b.id} db={db} b={b} now={now} withNumber onPress={() => router.push({ pathname: '/periksa/[id]', params: { id: b.id } })} />
      ))}
      {!list.length ? (
        <T v="text" color={C.ink3} center style={{ paddingVertical: 36 }}>
          {tab === 'menunggu' ? 'Tidak ada pengajuan yang menunggu' : 'Tidak ada pengajuan'}
        </T>
      ) : null}
    </Screen>
  );
}
