// Format tanggal dan jam
export const OPEN = 7 * 60;
export const CLOSE = 21 * 60;

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
export const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const pad = (n: number) => String(n).padStart(2, '0');

export function toISO(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISO(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(now = Date.now()) {
  return toISO(new Date(now));
}

export function addDays(iso: string, n: number) {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function weekday(iso: string) {
  return fromISO(iso).getDay();
}

export function hm(min: number) {
  return `${pad(Math.floor(min / 60))}.${pad(min % 60)}`;
}

export function range(start: number, end: number) {
  return `${hm(start)}–${hm(end)}`;
}

export function dateLong(iso: string) {
  const d = fromISO(iso);
  return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

export function dateShort(iso: string) {
  const d = fromISO(iso);
  return `${HARI_PENDEK[d.getDay()]}, ${d.getDate()} ${BULAN_PENDEK[d.getMonth()]} ${d.getFullYear()}`;
}

export function dateTiny(iso: string) {
  const d = fromISO(iso);
  return `${HARI_PENDEK[d.getDay()]}, ${d.getDate()} ${BULAN_PENDEK[d.getMonth()]}`;
}

export function dayParts(iso: string) {
  const d = fromISO(iso);
  return {
    dow: HARI_PENDEK[d.getDay()],
    day: d.getDate(),
    mon: BULAN_PENDEK[d.getMonth()].toUpperCase(),
    month: BULAN[d.getMonth()],
    year: d.getFullYear(),
  };
}

export function monthLabel(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return `${BULAN[m - 1]} ${y}`;
}

export function monthKey(iso: string) {
  return iso.slice(0, 7);
}

export function stamp(ts: number) {
  const d = new Date(ts);
  return `${HARI_PENDEK[d.getDay()]}, ${d.getDate()} ${BULAN_PENDEK[d.getMonth()]} ${d.getFullYear()} · ${pad(d.getHours())}.${pad(d.getMinutes())}`;
}

export function ago(ts: number, now = Date.now()) {
  const m = Math.round((now - ts) / 60000);
  if (m < 1) return 'baru saja';
  if (m < 60) return `${m} menit lalu`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.round(h / 24);
  return `${d} hari lalu`;
}

export function greetingDate() {
  const d = new Date();
  return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]}`.toUpperCase();
}

export function nowMinutes(now = Date.now()) {
  const d = new Date(now);
  return d.getHours() * 60 + d.getMinutes();
}

export function overlaps(a1: number, a2: number, b1: number, b2: number) {
  return a1 < b2 && b1 < a2;
}

export function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

export function dayMonth(iso: string) {
  const d = fromISO(iso);
  return `${d.getDate()} ${BULAN_PENDEK[d.getMonth()]}`;
}

export function when(ts: number, now = Date.now()) {
  const d = new Date(ts);
  const day = toISO(d);
  const today = todayISO(now);
  const t = `${pad(d.getHours())}.${pad(d.getMinutes())}`;
  if (day === today) return `Hari ini, ${t}`;
  if (day === addDays(today, -1)) return `Kemarin, ${t}`;
  return `${dayMonth(day)}, ${t}`;
}

export function stampLong(ts: number) {
  const d = new Date(ts);
  return `${dateLong(toISO(d))} · ${pad(d.getHours())}.${pad(d.getMinutes())}`;
}
