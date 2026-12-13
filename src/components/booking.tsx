// Kepala detail pengajuan dan riwayat status
import { View } from 'react-native';

import type { Booking, DB } from '@/data/types';
import { stampLong } from '@/lib/time';
import { C, S } from '@/theme';
import { approverLabel } from './shared';
import { Badge, Card, StatusChip, T } from './ui';

export function BookingHead({ b, late }: { b: Booking; late?: boolean }) {
  return (
    <View style={{ gap: 8, paddingHorizontal: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <T v="small" color={C.ink3} tabular>
          {b.id}
        </T>
        {late ? <Badge label="Lewat batas" fg="#FFFFFF" bg={C.brand} /> : <StatusChip status={b.status} />}
      </View>
      <T v="title" style={{ fontSize: 21 }}>
        {b.title}
      </T>
    </View>
  );
}

export function StatusTimeline({ db, b }: { db: DB; b: Booking }) {
  const who = approverLabel(db, b);
  type Step = { title: string; sub: string; dot: 'done' | 'now' | 'todo' | 'ok' | 'bad' | 'cancel'; line: boolean };
  const steps: Step[] = [{ title: 'Diajukan', sub: stampLong(b.createdAt), dot: 'done', line: true }];
  if (b.status === 'menunggu') {
    steps.push({ title: `Ditinjau ${who}`, sub: 'Sedang diproses', dot: 'now', line: true });
    steps.push({ title: 'Keputusan', sub: '', dot: 'todo', line: false });
  } else if (b.status === 'dibatalkan') {
    steps.push({ title: 'Dibatalkan oleh peminjam', sub: b.cancelledAt ? stampLong(b.cancelledAt) : '', dot: 'cancel', line: false });
  } else {
    steps.push({
      title: `${b.status === 'disetujui' ? 'Disetujui' : 'Ditolak'} ${who}`,
      sub: b.reviewedAt ? stampLong(b.reviewedAt) : '',
      dot: b.status === 'disetujui' ? 'ok' : 'bad',
      line: false,
    });
  }
  const dotStyle = (d: Step['dot']) =>
    ({
      done: { backgroundColor: C.ink },
      now: { backgroundColor: C.surface, borderWidth: 2, borderColor: C.brand },
      todo: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.dashed },
      ok: { backgroundColor: C.ok },
      bad: { backgroundColor: C.bad },
      cancel: { backgroundColor: C.mute },
    })[d];

  return (
    <Card style={{ padding: S.lg }}>
      {steps.map((s, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ alignItems: 'center', width: 14 }}>
            <View style={[{ width: 12, height: 12, borderRadius: 6 }, dotStyle(s.dot)]} />
            {s.line ? <View style={{ flex: 1, width: 2, minHeight: 22, backgroundColor: s.dot === 'now' ? '#E3E3E3' : C.ink }} /> : null}
          </View>
          <View style={{ flex: 1, gap: 2, paddingBottom: s.line ? 14 : 0, marginTop: -3 }}>
            <T v="textStrong" color={s.dot === 'todo' ? C.muted : C.ink}>
              {s.title}
            </T>
            {s.sub ? (
              <T v="small" color={C.ink3} tabular style={{ fontSize: 12.5 }}>
                {s.sub}
              </T>
            ) : null}
          </View>
        </View>
      ))}
    </Card>
  );
}

