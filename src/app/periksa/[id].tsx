// AG-02 / AP-03 Periksa pengajuan, setujui atau tolak (UC-08, UC-09)
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BookingHead } from '@/components/booking';
import { ident, levelLabel, roomLoc } from '@/components/shared';
import { useToast } from '@/components/toast';
import { Avatar, Button, Card, DL, Empty, Field, Notice, PdfRow, Pill, Screen, Sheet, T, TopBar, useBack } from '@/components/ui';
import { isOverdue, occupied, roomById, userById } from '@/data/logic';
import { useStore } from '@/data/store';
import { openLetter } from '@/lib/files';
import { dateLong, overlaps, range, stampLong, toISO } from '@/lib/time';
import { C, F, R, S, STATUS } from '@/theme';
import { useNow } from '@/lib/useNow';

const QUICK = ['Ruangan dipakai kegiatan lain', 'Surat permohonan belum ditandatangani', 'Jumlah peserta melebihi kapasitas', 'Tingkat kegiatan tidak sesuai'];

export default function Periksa() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, decide, me } = useStore();
  const back = useBack();
  const toast = useToast();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [reasonError, setReasonError] = useState(false);
  const [busy, setBusy] = useState(false);
  const now = useNow();
  const b = db.bookings.find((x) => x.id === id);

  if (!b || !me) {
    return (
      <Screen header={<TopBar title="Periksa Pengajuan" />} headerBg={C.surface}>
        <Empty title="Pengajuan tidak ditemukan" />
      </Screen>
    );
  }
  const room = roomById(db, b.roomId);
  const user = userById(db, b.userId);
  const pending = b.status === 'menunggu';
  const sched = occupied(db, b.roomId, b.date, b.id);
  const clash = sched.find((o) => overlaps(o.start, o.end, b.start, b.end) && (o.kind === 'kuliah' || o.booking.status === 'disetujui'));
  const rows = [...sched.map((o) => ({ start: o.start, end: o.end, title: o.kind === 'kuliah' ? o.title : o.booking.title, self: false })), { start: b.start, end: b.end, title: 'Pengajuan ini', self: true }].sort(
    (x, y) => x.start - y.start,
  );

  const approve = async () => {
    if (clash) return toast('Bentrok dengan kegiatan lain');
    setBusy(true);
    const r = await decide(b.id, 'disetujui', note.trim());
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast('Keputusan berhasil disimpan');
  };

  const reject = async () => {
    if (!reason.trim()) return setReasonError(true);
    setBusy(true);
    const r = await decide(b.id, 'ditolak', reason.trim());
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setRejecting(false);
    toast('Keputusan berhasil disimpan');
  };

  const decided = STATUS[b.status];

  return (
    <Screen
      header={<TopBar title="Periksa Pengajuan" />}
      headerBg={C.surface}
      contentStyle={{ paddingTop: S.lg, gap: 12 }}
      footer={
        pending ? (
          <>
            <Button
              title="Tolak"
              variant="outline"
              onPress={() => {
                setReason('');
                setReasonError(false);
                setRejecting(true);
              }}
            />
            <Button title="Setujui" variant="ok" onPress={approve} loading={busy && !rejecting} dim={!!clash} />
          </>
        ) : (
          <Button title="Kembali ke daftar" variant="secondary" onPress={back} />
        )
      }>
      <BookingHead b={b} late={isOverdue(b, now)} />

      <Card style={styles.person}>
        <Avatar name={user?.name ?? b.org} />
        <View style={{ flex: 1, gap: 2 }}>
          <T v="label">{user?.name}</T>
          <T v="small" color={C.ink3} tabular>
            {ident(user)}
          </T>
        </View>
      </Card>

      <Card style={{ padding: S.lg, gap: 14 }}>
        <DL
          rows={[
            ['Ruangan', `${room?.name} · ${roomLoc(db, room)}`],
            ['Tanggal', dateLong(b.date)],
            ['Jam', range(b.start, b.end)],
            ['Tingkat', levelLabel(b)],
            ['Diajukan', stampLong(b.createdAt)],
          ]}
        />
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T v="small" color={C.muted}>
              Peserta / kapasitas
            </T>
            <T v="small" tabular>
              {b.participants} / {room?.capacity}
            </T>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.min(100, (b.participants / Math.max(1, room?.capacity ?? 1)) * 100)}%` }]} />
          </View>
        </View>
      </Card>

      <Card style={{ paddingHorizontal: S.lg, paddingVertical: 14, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T v="textStrong">Jadwal ruangan hari itu</T>
          <T v="small" color={clash ? C.error : C.ok}>
            {clash ? 'Bentrok' : 'Tidak bentrok'}
          </T>
        </View>
        {rows.map((x, i) => {
          const conflict = !x.self && overlaps(x.start, x.end, b.start, b.end);
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
              <T v="small" tabular color={x.self ? C.ink : conflict ? C.error : C.ink3} style={{ width: 92, fontFamily: x.self ? F.semibold : F.regular }}>
                {range(x.start, x.end)}
              </T>
              <T v="small" color={x.self ? C.ink : conflict ? C.error : C.ink3} style={{ flex: 1, fontFamily: x.self ? F.semibold : F.regular }}>
                {x.title}
              </T>
            </View>
          );
        })}
      </Card>

      <PdfRow name={b.letter.name} onOpen={() => openLetter(db, b)} />

      {pending ? (
        <Field label="Catatan" value={note} onChangeText={setNote} placeholder="Opsional" multiline maxLength={200} />
      ) : (
        <View style={[styles.decided, { backgroundColor: decided.bg }]}>
          <T v="textStrong" color={decided.fg}>
            {b.status === 'disetujui' ? 'Disetujui' : b.status === 'ditolak' ? 'Ditolak' : 'Dibatalkan peminjam'}
            {b.reviewedAt || b.cancelledAt ? ` · ${dateLong(toISO(new Date((b.reviewedAt ?? b.cancelledAt)!)))}` : ''}
          </T>
          {b.status === 'ditolak' || b.reviewNote || (b.status === 'dibatalkan' && b.cancelReason) ? (
            <T v="small" color={decided.fg} style={{ fontSize: 13.5, lineHeight: 19 }}>
              {b.status === 'ditolak' ? b.rejectReason : b.status === 'dibatalkan' ? `Alasan pembatalan: ${b.cancelReason}` : b.reviewNote}
            </T>
          ) : null}
        </View>
      )}
      {error && !rejecting ? <Notice tone="bad">{error}</Notice> : null}

      <Sheet visible={rejecting} onClose={() => setRejecting(false)}>
        <View style={{ gap: 14 }}>
          <T v="h2">Tolak pengajuan</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {QUICK.map((q) => (
              <Pill
                key={q}
                label={q}
                on={reason === `${q}.`}
                onPress={() => {
                  setReason(`${q}.`);
                  setReasonError(false);
                }}
              />
            ))}
          </View>
          <Field
            label="Alasan penolakan"
            value={reason}
            onChangeText={(t) => {
              setReason(t);
              setReasonError(false);
            }}
            multiline
            maxLength={200}
            placeholder="Tulis alasan penolakan"
            error={reasonError ? 'Alasan penolakan wajib diisi' : (error ?? null)}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Batal" variant="secondary" onPress={() => setRejecting(false)} width={110} />
            <Button title="Tolak Pengajuan" onPress={reject} loading={busy} />
          </View>
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: S.lg, paddingVertical: 14 },
  track: { height: 6, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: C.ink },
  decided: { borderRadius: R.card, paddingHorizontal: S.lg, paddingVertical: 14, gap: 4 },
});
