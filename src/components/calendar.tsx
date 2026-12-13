// Deretan tanggal dan kalender bulanan
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { BULAN_PENDEK, addDays, dayParts, fromISO, toISO, todayISO, weekday } from '@/lib/time';
import { C, F } from '@/theme';
import { Button, Sheet, T } from './ui';
import { useNow } from '@/lib/useNow';

const DOW = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function mondayOf(iso: string) {
  const wd = weekday(iso);
  return addDays(iso, wd === 0 ? -6 : 1 - wd);
}

function ArrowBtn({ dir, onPress, disabled, label }: { dir: 'l' | 'r'; onPress: () => void; disabled?: boolean; label: string }) {
  const Icon = dir === 'l' ? ChevronLeft : ChevronRight;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={label} hitSlop={4} style={({ pressed }) => [styles.arrow, pressed && { backgroundColor: C.sunken }]}>
      <Icon size={18} color={disabled ? C.dashed : C.ink} strokeWidth={2} />
    </Pressable>
  );
}

function HeadButton({ label, onPress, hint }: { label: string; onPress: () => void; hint: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={hint}
      hitSlop={4}
      style={({ pressed }) => [styles.headBtn, pressed && { backgroundColor: C.sunken }]}>
      <T v="label" tabular>
        {label}
      </T>
      <ChevronDown size={16} color={C.ink2} strokeWidth={2} />
    </Pressable>
  );
}

function PickCell({ label, on, current, disabled, onPress }: { label: string; on: boolean; current: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pickCell,
        on ? { backgroundColor: C.brand } : current ? { backgroundColor: C.brandSoft } : null,
        pressed && !on && { backgroundColor: C.sunken },
      ]}>
      <Text
        style={[
          styles.pickText,
          { color: on ? '#FFFFFF' : disabled ? '#C4C4C4' : current ? C.brand : C.ink },
          (on || current) && { fontFamily: F.semibold },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function MonthGrid({
  value,
  onPick,
  minDate: minDateProp,
  marks,
  title = true,
}: {
  value: string;
  onPick: (iso: string) => void;
  minDate?: string | null;
  marks?: Set<string>;
  title?: boolean;
}) {
  const now = useNow();
  const today = todayISO(now);
  const minDate = minDateProp === undefined ? today : minDateProp;
  const [cursor, setCursor] = useState(() => value.slice(0, 7));
  const [view, setView] = useState<'days' | 'months' | 'years'>('days');
  const [y, m] = cursor.split('-').map(Number);
  const [yearPage, setYearPage] = useState(() => y - (y % 12));
  const first = new Date(y, m - 1, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(y, m, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => toISO(new Date(y, m - 1, i + 1)))];
  while (cells.length % 7) cells.push(null);
  const ym = (yy: number, mm: number) => `${yy}-${String(mm).padStart(2, '0')}`;
  const shift = (n: number) => {
    const d = new Date(y, m - 1 + n, 1);
    setCursor(ym(d.getFullYear(), d.getMonth() + 1));
  };
  const minYM = minDate ? minDate.slice(0, 7) : null;
  const minY = minDate ? Number(minDate.slice(0, 4)) : null;
  const canPrev = !minYM || cursor > minYM;
  const p = dayParts(`${cursor}-01`);
  const todayYM = today.slice(0, 7);
  const todayY = Number(today.slice(0, 4));

  const openYears = () => {
    setYearPage(y - (y % 12));
    setView('years');
  };
  const pickYear = (yy: number) => {
    const next = ym(yy, m);
    setCursor(minYM && next < minYM ? minYM : next);
    setView('months');
  };
  const pickMonth = (mm: number) => {
    setCursor(ym(y, mm));
    setView('days');
  };

  if (view === 'months') {
    return (
      <View>
        <View style={styles.monthHead}>
          <ArrowBtn dir="l" label="Tahun sebelumnya" onPress={() => setCursor(ym(y - 1, m))} disabled={minY !== null && y - 1 < minY} />
          <HeadButton label={String(y)} onPress={openYears} hint="Pilih tahun" />
          <ArrowBtn dir="r" label="Tahun berikutnya" onPress={() => setCursor(ym(y + 1, m))} />
        </View>
        <View style={styles.pickGrid}>
          {BULAN_PENDEK.map((name, i) => {
            const key = ym(y, i + 1);
            const disabled = !!minYM && key < minYM;
            return (
              <PickCell key={name} label={name} on={key === cursor} current={key === todayYM} disabled={disabled} onPress={() => pickMonth(i + 1)} />
            );
          })}
        </View>
      </View>
    );
  }

  if (view === 'years') {
    const years = Array.from({ length: 12 }, (_, i) => yearPage + i);
    return (
      <View>
        <View style={styles.monthHead}>
          <ArrowBtn dir="l" label="12 tahun sebelumnya" onPress={() => setYearPage(yearPage - 12)} disabled={minY !== null && yearPage <= minY} />
          <T v="label" tabular>
            {years[0]} – {years[11]}
          </T>
          <ArrowBtn dir="r" label="12 tahun berikutnya" onPress={() => setYearPage(yearPage + 12)} />
        </View>
        <View style={styles.pickGrid}>
          {years.map((yy) => (
            <PickCell key={yy} label={String(yy)} on={yy === y} current={yy === todayY} disabled={minY !== null && yy < minY} onPress={() => pickYear(yy)} />
          ))}
        </View>
      </View>
    );
  }

  return (
    <View>
      {title ? (
        <View style={styles.monthHead}>
          <ArrowBtn dir="l" label="Bulan sebelumnya" onPress={() => shift(-1)} disabled={!canPrev} />
          <HeadButton label={`${p.month} ${p.year}`} onPress={() => setView('months')} hint="Pilih bulan dan tahun" />
          <ArrowBtn dir="r" label="Bulan berikutnya" onPress={() => shift(1)} />
        </View>
      ) : null}
      <View style={styles.row}>
        {DOW.map((d) => (
          <Text key={d} style={styles.dow}>
            {d}
          </Text>
        ))}
      </View>
      <View style={[styles.row, { flexWrap: 'wrap', rowGap: 2 }]}>
        {cells.map((iso, i) => {
          if (!iso) return <View key={i} style={styles.cell} />;
          const past = !!minDate && iso < minDate;
          const on = iso === value;
          const isToday = iso === today;
          const sun = fromISO(iso).getDay() === 0;
          return (
            <Pressable
              key={iso}
              disabled={past}
              onPress={() => onPick(iso)}
              style={[styles.cell, styles.day, on ? { backgroundColor: C.brand } : isToday ? { backgroundColor: C.brandSoft } : null]}>
              <Text
                style={[
                  styles.dayText,
                  { color: on ? '#FFFFFF' : past ? '#C4C4C4' : isToday ? C.brand : sun ? C.brand : C.ink },
                  (on || isToday) && { fontFamily: F.semibold },
                ]}>
                {fromISO(iso).getDate()}
              </Text>
              <View style={[styles.mark, { backgroundColor: marks?.has(iso) && !on ? C.faint : 'transparent' }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function WeekStrip({ value, onPick, marks, allowPast }: { value: string; onPick: (iso: string) => void; marks?: Set<string>; allowPast?: boolean }) {
  const today = todayISO(useNow());
  const monday = mondayOf(value);
  return (
    <View style={styles.row}>
      {Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((iso, i) => {
        const on = iso === value;
        const past = iso < today;
        return (
          <Pressable
            key={iso}
            disabled={past && !allowPast}
            onPress={() => onPick(iso)}
            style={[styles.weekDay, on ? { backgroundColor: C.brand } : null]}>
            <Text style={[styles.weekDow, { color: on ? '#FFFFFF' : past ? '#C4C4C4' : iso === today ? C.brand : C.ink, opacity: 0.75 }]}>{DOW[i]}</Text>
            <Text style={[styles.weekNum, { color: on ? '#FFFFFF' : past ? '#C4C4C4' : iso === today ? C.brand : C.ink }]}>{fromISO(iso).getDate()}</Text>
            <View style={[styles.mark, { backgroundColor: marks?.has(iso) && !on ? C.faint : 'transparent' }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

export function DatePickerSheet({
  visible,
  value,
  onPick,
  onClose,
  minDate,
  title = 'Pilih tanggal',
}: {
  visible: boolean;
  value: string;
  onPick: (iso: string) => void;
  onClose: () => void;
  minDate?: string | null;
  title?: string;
}) {
  const today = todayISO(useNow());
  const min = minDate === undefined ? today : minDate;
  const pick = (iso: string) => {
    onPick(iso);
    onClose();
  };

  useEffect(() => {
    if (Platform.OS !== 'android' || !visible) return;
    DateTimePickerAndroid.open({
      value: fromISO(value),
      mode: 'date',
      minimumDate: min ? fromISO(min) : undefined,
      onValueChange: (_e, d) => pick(toISO(d)),
      onDismiss: onClose,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (Platform.OS === 'android') return null;

  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      {Platform.OS === 'ios' ? (
        <DateTimePicker
          value={fromISO(value)}
          mode="date"
          display="inline"
          locale="id-ID"
          themeVariant="light"
          accentColor={C.brand}
          minimumDate={min ? fromISO(min) : undefined}
          onValueChange={(_e, d) => pick(toISO(d))}
          style={{ alignSelf: 'stretch' }}
        />
      ) : (
        <MonthGrid value={value} onPick={pick} minDate={min} />
      )}
      {value !== today ? <Button title="Hari ini" variant="secondary" onPress={() => pick(today)} style={{ flex: 0, marginTop: 8 }} /> : null}
    </Sheet>
  );
}

export { ArrowBtn };

const styles = StyleSheet.create({
  monthHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 8 },
  headBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, height: 36, borderRadius: 10 },
  pickGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, paddingTop: 4, paddingBottom: 6 },
  pickCell: { width: '33.333%', height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pickText: { fontFamily: F.regular, fontSize: 15, fontVariant: ['tabular-nums'] },
  arrow: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row' },
  dow: { width: `${100 / 7}%`, textAlign: 'center', fontFamily: F.regular, fontSize: 11.5, color: '#8F8F8F', paddingBottom: 4 },
  cell: { width: `${100 / 7}%`, height: 42 },
  day: { borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dayText: { fontFamily: F.regular, fontSize: 14, fontVariant: ['tabular-nums'] },
  mark: { width: 4, height: 4, borderRadius: 2 },
  weekDay: { flex: 1, height: 58, marginHorizontal: 2, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 2 },
  weekDow: { fontFamily: F.regular, fontSize: 11 },
  weekNum: { fontFamily: F.semibold, fontSize: 16, fontVariant: ['tabular-nums'] },
});
