// AP-02 Rekap penggunaan ruangan (UC-12)
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { IconChevronDown } from '@/components/icons';
import { Button, Card, PageHeader, Pill, Screen, T } from '@/components/ui';
import { rekap } from '@/data/logic';
import { useStore } from '@/data/store';
import { exportRekap, exportRekapExcel } from '@/lib/files';
import { BULAN_PENDEK, monthKey, monthLabel, todayISO } from '@/lib/time';
import { useNow } from '@/lib/useNow';
import { C, F, S } from '@/theme';

export default function Rekap() {
  const { db, recordRekap } = useStore();
  const today = todayISO(useNow());
  const months = [2, 1, 0].map((k) => {
    const [y, m] = today.split('-').map(Number);
    const d = new Date(y, m - 1 - k, 1);
    return { key: monthKey(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`), label: BULAN_PENDEK[d.getMonth()] };
  });
  const [ym, setYm] = useState(months[2].key);
  const [building, setBuilding] = useState<string>('all');
  const [busy, setBusy] = useState<'pdf' | 'xlsx' | null>(null);
  const r = rekap(db, ym, building, today);
  const record = (format: 'PDF' | 'Excel') => {
    const ids = building === 'all' ? r.byBuilding.map((x) => x.building.id) : [building];
    recordRekap(
      monthLabel(ym),
      format,
      ids.map((id) => {
        const g = rekap(db, ym, id, today);
        return { buildingId: id, total: g.total, use: g.use };
      }),
    );
  };

  const head = r.byBuilding.slice(0, 6);
  const rest = r.byBuilding.slice(6).reduce((n, x) => n + x.count, 0);
  const maxB = Math.max(1, ...r.byBuilding.map((x) => x.count));
  const bars = [
    ...head.map((x, i) => ({ id: x.building.id, name: x.building.name, v: x.count, on: building === 'all' ? i === 0 : x.building.id === building })),
    ...(rest ? [{ id: 'rest', name: 'Gedung lainnya', v: rest, on: false }] : []),
  ];
  const withData = r.byBuilding.map((x) => x.building.id);
  const cycle = () => {
    const k = withData.indexOf(building);
    setBuilding(k < 0 ? (withData[0] ?? 'all') : k >= withData.length - 1 ? 'all' : withData[k + 1]);
  };
  const bLabel = building === 'all' ? 'Semua gedung' : (db.buildings.find((b) => b.id === building)?.name.replace('Telkom University ', '') ?? '');

  return (
    <Screen
      tabScreen
      headerBg={C.surface}
      header={
        <PageHeader title="Rekap Penggunaan">
          <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: S.xl }}>
            {months.map((m) => (
              <Pill strong key={m.key} label={m.label} on={ym === m.key} onPress={() => setYm(m.key)} />
            ))}
            <Pressable onPress={cycle} style={styles.cycle}>
              <Text style={styles.cycleText} numberOfLines={1}>
                {bLabel}
              </Text>
              <IconChevronDown size={14} color={C.ink} />
            </Pressable>
          </View>
        </PageHeader>
      }
      contentStyle={{ paddingTop: S.lg, paddingBottom: 24, gap: 12 }}>
      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Metric label="Total peminjaman" value={String(r.total)} />
          <Metric label="Tingkat pemakaian" value={`${r.use}%`} sep />
        </View>
        <View style={styles.counts}>
          <T v="small" color={C.ink2} tabular>
            Disetujui <T v="smallStrong">{r.approved}</T>
          </T>
          <T v="small" color={C.ink2} tabular>
            Ditolak <T v="smallStrong">{r.rejected}</T>
          </T>
          <T v="small" color={C.ink2} tabular>
            Dibatalkan <T v="smallStrong">{r.cancelled}</T>
          </T>
        </View>
        {!r.total ? (
          <T v="small" color={C.ink3} style={{ paddingHorizontal: S.lg, paddingBottom: 12 }}>
            Belum ada data peminjaman pada periode ini
          </T>
        ) : null}
      </Card>

      <Card style={{ padding: S.lg, gap: 12 }}>
        <T v="textStrong">Peminjaman per gedung</T>
        {bars.map((x) => (
          <View key={x.id} style={{ gap: 5 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
              <T v="small" style={{ fontSize: 13 }}>
                {x.name}
              </T>
              <T v="small" tabular style={{ fontSize: 13 }}>
                {x.v}
              </T>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${Math.min(100, (x.v / maxB) * 100)}%`, backgroundColor: x.on ? C.brand : building === 'all' ? '#D9A3A3' : '#E6E6E6' }]} />
            </View>
          </View>
        ))}
      </Card>

      <Card style={{ padding: S.lg, gap: 2 }}>
        <T v="textStrong" style={{ marginBottom: 6 }}>
          Pemakaian tertinggi
        </T>
        {r.rooms.slice(0, 4).map((x, i) => (
          <View key={x.room.id} style={styles.rank}>
            <T v="tiny" color={C.muted} tabular style={{ width: 16 }}>
              {i + 1}
            </T>
            <T v="text" style={{ flex: 1 }} numberOfLines={1}>
              {x.room.univ ? db.buildings.find((b) => b.id === x.room.buildingId)?.name : x.room.name}
            </T>
            <T v="smallStrong" tabular>
              {Math.round(x.utilization * 100)}%
            </T>
          </View>
        ))}
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button
          title="Unduh PDF"
          variant="secondary"
          loading={busy === 'pdf'}
          style={{ minHeight: 48 }}
          onPress={async () => {
            setBusy('pdf');
            await exportRekap(db, ym, building);
            record('PDF');
            setBusy(null);
          }}
        />
        <Button
          title="Unduh Excel"
          loading={busy === 'xlsx'}
          style={{ minHeight: 48 }}
          onPress={async () => {
            setBusy('xlsx');
            await exportRekapExcel(db, ym, building);
            record('Excel');
            setBusy(null);
          }}
        />
      </View>
    </Screen>
  );
}

function Metric({ label, value, sep }: { label: string; value: string; sep?: boolean }) {
  return (
    <View style={[{ flex: 1, paddingHorizontal: S.lg, paddingVertical: 14, gap: 2, borderBottomWidth: 1, borderBottomColor: C.line }, sep && { borderLeftWidth: 1, borderLeftColor: C.line }]}>
      <T v="tiny" color={C.muted}>
        {label}
      </T>
      <T v="display" tabular style={{ fontSize: 26 }}>
        {value}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  cycle: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingLeft: 12, paddingRight: 8, borderRadius: 17, borderWidth: 1, borderColor: C.lineStrong, backgroundColor: C.surface, maxWidth: 170 },
  cycleText: { fontFamily: F.regular, fontSize: 13, color: C.ink, flexShrink: 1 },
  counts: { flexDirection: 'row', gap: 18, paddingHorizontal: S.lg, paddingVertical: 12 },
  track: { height: 8, borderRadius: 4, backgroundColor: '#F2F2F2', overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  rank: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.line },
});
