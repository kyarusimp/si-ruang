// PM-05 Form pengajuan peminjaman (UC-04), rekomendasi ruangan (UC-05)
import * as DocumentPicker from 'expo-document-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DatePickerSheet } from '@/components/calendar';
import { IconAlert, IconCalendar, IconCheck, IconChevronDown, IconUpload } from '@/components/icons';
import { roomLoc } from '@/components/shared';
import { Button, Card, ConfirmSheet, Field, PdfRow, Screen, Segmented, SelectBox, Sheet, Stepper, T, TopBar, useBack } from '@/components/ui';
import { MAX_LETTER_BYTES, cariRuanganAlternatif, conflictWith, roomById } from '@/data/logic';
import { useMe, useStore } from '@/data/store';
import type { Letter, Level } from '@/data/types';
import { persistFile } from '@/lib/files';
import { CLOSE, OPEN, dateLong, fileSize, hm, nowMinutes, range, todayISO } from '@/lib/time';
import { C, chip, F, R, S } from '@/theme';
import { useNow } from '@/lib/useNow';

const HOURS = Array.from({ length: (CLOSE - OPEN) / 60 + 1 }, (_, i) => OPEN + i * 60);

export default function Ajukan() {
  const { db, submitBooking } = useStore();
  const me = useMe();
  const router = useRouter();
  const back = useBack();
  const p = useLocalSearchParams<{ roomId?: string; date?: string; start?: string; end?: string; title?: string; pax?: string; level?: Level }>();
  const now = useNow();
  const today = todayISO(now);

  const [roomId, setRoomId] = useState<string | undefined>(p.roomId);
  const [date, setDate] = useState(p.date && p.date >= today ? p.date : today);
  const [start, setStart] = useState<number | null>(p.start ? Number(p.start) : 13 * 60);
  const [end, setEnd] = useState<number | null>(p.end ? Number(p.end) : 15 * 60);
  const [title, setTitle] = useState(p.title ?? '');
  const [level, setLevel] = useState<Level>(p.level === 'universitas' ? 'universitas' : 'gedung');
  const [pax, setPax] = useState(p.pax ? Number(p.pax) : 10);
  const [letter, setLetter] = useState<Letter | null>(null);
  const [sheet, setSheet] = useState<'room' | 'date' | 'start' | 'end' | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [letterError, setLetterError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const paramKey = [p.roomId, p.date, p.start, p.end].join('|');
  const [seenKey, setSeenKey] = useState(paramKey);
  if (paramKey !== seenKey) {
    setSeenKey(paramKey);
    if (p.roomId) setRoomId(p.roomId);
    if (p.date) setDate(p.date >= today ? p.date : today);
    if (p.start) setStart(Number(p.start));
    if (p.end) setEnd(Number(p.end));
  }

  const room = roomId ? roomById(db, roomId) : undefined;
  const hasTime = start != null && end != null;
  const past = hasTime && date === today && start! <= nowMinutes(now);
  const clash = room && hasTime && !past ? conflictWith(db, room.id, date, start!, end!) : undefined;
  const recs = clash && room ? cariRuanganAlternatif(db, room.id, date, start!, end!, pax) : [];
  const over = !!room && pax > room.capacity;
  const dirty = !!(title || letter);

  const valid = !!room && hasTime && !past && !clash && !!title.trim() && !over && !!letter;

  const startOpts = HOURS.slice(0, -1);
  const endOpts = start != null ? HOURS.filter((h) => h > start) : [];
  const pastHour = (h: number) => date === today && h < nowMinutes(now);

  const pickLetter = async () => {
    setLetterError(null);
    const res = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
    if (res.canceled) return;
    const a = res.assets[0];
    if (a.mimeType && a.mimeType !== 'application/pdf' && !a.name.toLowerCase().endsWith('.pdf')) {
      setLetterError('File harus berformat PDF.');
      return;
    }
    if ((a.size ?? 0) > MAX_LETTER_BYTES) {
      setLetterError(`Ukuran file ${fileSize(a.size ?? 0)}. Maksimal 2 MB.`);
      return;
    }
    const uri = await persistFile(a.uri, a.name);
    setLetter({ name: a.name, size: a.size ?? 0, uri });
  };

  const submit = async () => {
    setShowErrors(true);
    setError(null);
    if (!valid || !room || start == null || end == null || !letter) return;
    setBusy(true);
    const r = await submitBooking({ roomId: room.id, title, org: me.org ?? '', level, date, start, end, participants: pax, letter });
    setBusy(false);
    if (r.ok) router.replace({ pathname: '/berhasil/[id]', params: { id: r.value.id } });
    else if (r.error === 'CONFLICT') setError('Slot ini baru saja diambil orang lain. Pilih jam atau ruangan lain.');
    else setError(r.error);
  };

  const leave = () => (dirty ? setConfirmLeave(true) : back());

  return (
    <Screen
      header={<TopBar title="Ajukan Peminjaman" onBack={leave} />}
      headerBg={C.surface}
      contentStyle={{ paddingTop: 14, gap: 12 }}
      footer={
        <>
          <Button title="Batal" variant="secondary" onPress={leave} width={110} />
          <Button title="Kirim Pengajuan" onPress={submit} loading={busy} dim={!valid} />
        </>
      }>
      {}
      <Part n={1} title="Ruangan & waktu">
        <SelectBox label="Ruangan" onPress={() => setSheet('room')} icon={IconChevronDown} invalid={showErrors && !room}>
          {room ? (
            <View style={{ gap: 1, paddingVertical: 8 }}>
              <T v="label">{room.name}</T>
              <T v="tiny" color={C.ink3}>
                {roomLoc(db, room)} · {room.capacity} orang
              </T>
            </View>
          ) : (
            <T v="body" color={C.faint}>
              Pilih ruangan
            </T>
          )}
        </SelectBox>
        <SelectBox label="Tanggal" onPress={() => setSheet('date')} icon={IconCalendar}>
          <T v="body">{dateLong(date)}</T>
        </SelectBox>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <SelectBox label="Jam mulai" onPress={() => setSheet('start')} invalid={showErrors && start == null}>
            <T v="body" color={start != null ? C.ink : C.faint} tabular>
              {start != null ? hm(start) : 'Pilih'}
            </T>
          </SelectBox>
          <SelectBox label="Jam selesai" onPress={() => (start != null ? setSheet('end') : setSheet('start'))} invalid={showErrors && end == null}>
            <T v="body" color={end != null ? C.ink : C.faint} tabular>
              {end != null ? hm(end) : 'Pilih'}
            </T>
          </SelectBox>
        </View>

        {room && hasTime ? (
          past ? (
            <T v="small" color={C.error}>
              Jam sudah lewat
            </T>
          ) : clash ? (
            <View style={{ gap: 10 }}>
              <View style={styles.clash}>
                <View style={{ marginTop: 1 }}>
                  <IconAlert />
                </View>
                <T v="small" color={C.badInk} style={{ flex: 1, lineHeight: 19 }}>
                  Bentrok dengan {clash.kind === 'kuliah' ? clash.title : clash.booking.title} ({range(clash.start, clash.end)})
                </T>
              </View>
              <T v="smallStrong" color={C.ink2}>
                Ruangan kosong lainnya
              </T>
              {recs.length ? (
                recs.map((r) => (
                  <Pressable key={r.id} onPress={() => setRoomId(r.id)} style={({ pressed }) => [styles.rec, pressed && { backgroundColor: '#FAFAFA' }]}>
                    <View style={{ flex: 1, gap: 1 }}>
                      <T v="textStrong">{r.name}</T>
                      <T v="tiny" color={C.ink3}>
                        {roomLoc(db, r)} · {r.capacity} orang
                      </T>
                    </View>
                    <T v="smallStrong" color={C.brand}>
                      Pilih
                    </T>
                  </Pressable>
                ))
              ) : (
                <T v="small" color={C.ink3}>
                  Tidak ada ruangan lain yang kosong
                </T>
              )}
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <IconCheck />
              <T v="smallStrong" color={C.ok}>
                Tersedia
              </T>
            </View>
          )
        ) : null}
      </Part>

      {}
      <Part n={2} title="Data kegiatan">
        <Field label="Nama kegiatan" value={title} onChangeText={setTitle} placeholder="Nama kegiatan" maxLength={80} error={showErrors && !title.trim() ? 'Nama kegiatan wajib diisi' : null} />
        <View style={{ gap: 6 }}>
          <T v="smallStrong" color={C.ink2}>
            Tingkat kegiatan
          </T>
          <Segmented
            value={room?.univ ? 'universitas' : level}
            onChange={(v) => (room?.univ ? undefined : setLevel(v))}
            options={[
              { value: 'gedung', label: 'Gedung/Fakultas' },
              { value: 'universitas', label: 'Universitas' },
            ]}
          />
          <T v="tiny" color={C.ink3}>
            {room?.univ || level === 'universitas' ? 'Disetujui admin pusat' : 'Disetujui admin gedung'}
          </T>
        </View>
        <View style={{ gap: 6 }}>
          <T v="smallStrong" color={C.ink2}>
            Jumlah peserta
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Stepper value={pax} onChange={setPax} invalid={over} />
            <T v="small" color={C.ink3}>
              {room ? `Maks. ${room.capacity}` : ''}
            </T>
          </View>
          {over ? (
            <T v="tiny" color={C.error}>
              Melebihi kapasitas
            </T>
          ) : null}
        </View>
      </Part>

      {}
      <Part n={3} title="Surat permohonan">
        {letter ? (
          <View style={styles.fileBox}>
            <PdfRow name={letter.name} meta={`${fileSize(letter.size)} · PDF`} onRemove={() => setLetter(null)} />
          </View>
        ) : (
          <Pressable onPress={pickLetter} style={({ pressed }) => [styles.upload, pressed && { backgroundColor: C.sunken }]}>
            <IconUpload />
            <T v="textStrong" color={C.ink2}>
              Unggah surat
            </T>
            <T v="tiny" color={C.ink3}>
              PDF, maksimal 2 MB
            </T>
          </Pressable>
        )}
        {letterError || (showErrors && !letter) ? (
          <T v="tiny" color={C.error}>
            {letterError ?? 'Surat wajib diunggah'}
          </T>
        ) : null}
      </Part>

      {error ? (
        <View style={styles.clash}>
          <IconAlert />
          <T v="small" color={C.badInk} style={{ flex: 1 }}>
            {error}
          </T>
        </View>
      ) : null}

      <Sheet visible={sheet === 'room'} onClose={() => setSheet(null)} title="Pilih ruangan">
        <ScrollView style={{ maxHeight: 520 }} showsVerticalScrollIndicator={false}>
          {db.rooms
            .filter((r) => r.status === 'aktif')
            .map((r) => {
              const busy = hasTime && !!conflictWith(db, r.id, date, start!, end!);
              return (
                <Pressable
                  key={r.id}
                  onPress={() => {
                    setRoomId(r.id);
                    setSheet(null);
                  }}
                  style={({ pressed }) => [styles.roomOpt, pressed && { backgroundColor: '#FAFAFA' }]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T v="body" style={{ fontFamily: r.id === roomId ? F.bold : F.medium }}>
                      {r.name}
                    </T>
                    <T v="tiny" color={C.ink3}>
                      {roomLoc(db, r)} · {r.capacity} orang
                    </T>
                  </View>
                  {hasTime ? (
                    <T v="tinyStrong" color={busy ? C.bad : C.ok}>
                      {busy ? 'Terpakai' : 'Tersedia'}
                    </T>
                  ) : null}
                </Pressable>
              );
            })}
        </ScrollView>
      </Sheet>

      <DatePickerSheet
        visible={sheet === 'date'}
        value={date}
        minDate={today}
        title="Tanggal pemakaian"
        onClose={() => setSheet(null)}
        onPick={(d) => {
          setDate(d);
          if (d === today && start != null && start <= nowMinutes(now)) {
            setStart(null);
            setEnd(null);
          }
        }}
      />

      <Sheet visible={sheet === 'start' || sheet === 'end'} onClose={() => setSheet(null)} title={sheet === 'end' ? 'Jam selesai' : 'Jam mulai'}>
        <T v="small" color={C.ink3} style={{ marginBottom: 10, marginHorizontal: 4 }}>
          {sheet === 'end' ? `Mulai ${start != null ? hm(start) : ''} · pilih jam selesai` : 'Pilih jam mulai'}
        </T>
        <View style={styles.hours}>
          {(sheet === 'end' ? endOpts : startOpts).map((t) => {
            const on = sheet === 'end' ? t === end : t === start;
            const off = sheet === 'start' && pastHour(t);
            const c = chip(on);
            return (
              <Pressable
                key={t}
                disabled={off}
                onPress={() => {
                  if (sheet === 'start') {
                    setStart(t);
                    setEnd(Math.min(CLOSE, Math.max(t + 60, end != null && end > t ? end : t + 120)));
                    setSheet('end');
                  } else {
                    setEnd(t);
                    setSheet(null);
                  }
                }}
                style={[styles.hour, off ? styles.hourOff : { backgroundColor: c.backgroundColor, borderColor: c.borderColor }]}>
                <Text style={[styles.hourText, { color: off ? '#C4C4C4' : c.color }]}>{hm(t)}</Text>
              </Pressable>
            );
          })}
        </View>
      </Sheet>

      <ConfirmSheet
        visible={confirmLeave}
        title="Buang isian?"
        confirmLabel="Buang"
        cancelLabel="Lanjut isi"
        onConfirm={() => {
          setConfirmLeave(false);
          back();
        }}
        onClose={() => setConfirmLeave(false)}
      />
    </Screen>
  );
}

function Part({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <Card style={{ padding: S.lg, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={styles.num}>
          <Text style={{ fontFamily: F.semibold, fontSize: 12, color: C.brand }}>{n}</Text>
        </View>
        <T v="label">{title}</T>
      </View>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  num: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center' },
  clash: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderRadius: R.input, backgroundColor: C.badSoft },
  roomOpt: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: C.line, paddingHorizontal: 4 },
  rec: { minHeight: 54, borderWidth: 1, borderColor: C.lineStrong, borderRadius: R.input, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  upload: { height: 92, borderWidth: 1, borderStyle: 'dashed', borderColor: C.dashed, borderRadius: R.input, backgroundColor: '#FAFAFA', alignItems: 'center', justifyContent: 'center', gap: 4 },
  fileBox: { borderWidth: 1, borderColor: C.lineStrong, borderRadius: R.input, overflow: 'hidden' },
  hours: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  hour: { width: '23.5%', height: 42, borderRadius: R.input, borderWidth: 1, borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center' },
  hourOff: { backgroundColor: '#FAFAFA', borderColor: C.line },
  hourText: { fontFamily: F.regular, fontSize: 14, fontVariant: ['tabular-nums'] },
});
