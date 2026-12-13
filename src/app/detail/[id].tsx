// PM-09 Detail pengajuan (UC-06), PM-10 batalkan (UC-07)
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { BookingHead, StatusTimeline } from '@/components/booking';
import { ident, roomLoc } from '@/components/shared';
import { useToast } from '@/components/toast';
import { Button, Card, DL, Empty, Field, Notice, PdfRow, Pill, Screen, Sheet, T, TopBar } from '@/components/ui';
import { canCancel, roomById, userById } from '@/data/logic';
import { useStore } from '@/data/store';
import { openLetter } from '@/lib/files';
import { dateLong, range } from '@/lib/time';
import { C, R, S } from '@/theme';
import { useNow } from '@/lib/useNow';

const REASONS = ['Kegiatan dibatalkan', 'Jadwal kegiatan berubah', 'Sudah mendapat ruangan lain', 'Jumlah peserta berubah'];

export default function DetailPengajuan() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, cancelBooking } = useStore();
  const router = useRouter();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState(false);
  const now = useNow();
  const b = db.bookings.find((x) => x.id === id);

  if (!b) {
    return (
      <Screen header={<TopBar title="Detail Pengajuan" />} headerBg={C.surface}>
        <Empty title="Pengajuan tidak ditemukan" />
      </Screen>
    );
  }
  const room = roomById(db, b.roomId);
  const user = userById(db, b.userId);
  const cancellable = canCancel(b, now);
  const rebook = b.status === 'ditolak';

  return (
    <Screen
      header={<TopBar title="Detail Pengajuan" />}
      headerBg={C.surface}
      contentStyle={{ paddingTop: S.lg, gap: 12 }}
      footer={
        cancellable ? (
          <Button
            title="Batalkan Peminjaman"
            variant="outline"
            onPress={() => {
              setReason('');
              setReasonError(false);
              setError(null);
              setConfirm(true);
            }}
          />
        ) : rebook ? (
          <Button
            title="Ajukan lagi"
            onPress={() =>
              router.push({
                pathname: '/ajukan',
                params: { roomId: b.roomId, date: b.date, start: String(b.start), end: String(b.end), title: b.title, pax: String(b.participants), level: b.level },
              })
            }
          />
        ) : undefined
      }>
      <BookingHead b={b} />
      <StatusTimeline db={db} b={b} />
      {b.status === 'ditolak' && b.rejectReason ? (
        <Notice tone="bad">
          <T v="smallStrong" color={C.badInk}>
            Alasan penolakan:{' '}
          </T>
          {b.rejectReason}
        </Notice>
      ) : null}
      {b.status === 'dibatalkan' && b.cancelReason ? (
        <Notice tone="neutral">
          <T v="smallStrong" color={C.ink2}>
            Alasan pembatalan:{' '}
          </T>
          {b.cancelReason}
        </Notice>
      ) : null}
      {b.reviewNote ? (
        <Card style={{ paddingHorizontal: 14, paddingVertical: 12 }}>
          <T v="small" color={C.ink2} style={{ lineHeight: 19 }}>
            <T v="smallStrong">Catatan admin: </T>
            {b.reviewNote}
          </T>
        </Card>
      ) : null}
      <Card style={{ padding: S.lg }}>
        <DL
          rows={[
            ['Ruangan', `${room?.name ?? '-'} · ${roomLoc(db, room)}`],
            ['Tanggal', dateLong(b.date)],
            ['Jam', range(b.start, b.end)],
            ['Tingkat', `${b.level === 'universitas' ? 'Universitas' : 'Gedung/Fakultas'}`],
            ['Peserta', `${b.participants} dari kapasitas ${room?.capacity ?? '-'}`],
            [
              'Peminjam',
              <View key="p" style={{ gap: 1 }}>
                <T v="text">{user?.name}</T>
                <T v="tiny" color={C.ink3} tabular>
                  {ident(user)}
                </T>
              </View>,
            ],
          ]}
        />
      </Card>
      <PdfRow name={b.letter.name} onOpen={() => openLetter(db, b)} />
      {error ? <Notice tone="bad">{error}</Notice> : null}

      <Sheet visible={confirm} onClose={() => setConfirm(false)}>
        <View style={{ gap: 14 }}>
          <T v="h2">Batalkan peminjaman?</T>
          <View style={{ backgroundColor: C.subtle, borderRadius: R.button, paddingHorizontal: 14, paddingVertical: 12, gap: 3 }}>
            <T v="textStrong">{b.title}</T>
            <T v="small" color={C.ink2} tabular>
              {room?.name} · {dateLong(b.date)} · {range(b.start, b.end)}
            </T>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {REASONS.map((q) => (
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
            label="Alasan pembatalan"
            value={reason}
            onChangeText={(t) => {
              setReason(t);
              setReasonError(false);
            }}
            multiline
            maxLength={200}
            placeholder="Tulis alasan pembatalan"
            error={reasonError ? 'Alasan pembatalan wajib diisi' : null}
          />
          <T v="small" color={C.ink3}>
            Alasan dikirim ke admin. Slot akan dibuka untuk peminjam lain.
          </T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Tidak" variant="secondary" onPress={() => setConfirm(false)} />
            <Button
              title="Ya, Batalkan"
              loading={busy}
              onPress={async () => {
                if (!reason.trim()) return setReasonError(true);
                setBusy(true);
                const r = await cancelBooking(b.id, reason);
                setBusy(false);
                setConfirm(false);
                if (r.ok) toast('Peminjaman berhasil dibatalkan');
                else setError(r.error);
              }}
            />
          </View>
        </View>
      </Sheet>
    </Screen>
  );
}
