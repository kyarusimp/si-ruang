// Buka surat permohonan, unduh rekap PDF dan Excel
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';
import { Alert, Platform } from 'react-native';

import { buildingOf, rekap, roomById, userById } from '@/data/logic';
import { signedLetterUrl } from '@/data/remote';
import type { Booking, DB } from '@/data/types';
import { dateLong, hm, monthLabel, range, stamp } from './time';
import { buildXlsx } from './xlsx';

export async function persistFile(uri: string, name: string) {
  if (Platform.OS === 'web') return uri;
  try {
    const dir = new Directory(Paths.document, 'siruang');
    if (!dir.exists) dir.create();
    const safe = `${Date.now()}-${name.replace(/[^\w.-]+/g, '_')}`;
    const dest = new File(dir, safe);
    await Promise.resolve(new File(uri).copy(dest));
    return dest.uri;
  } catch {
    return uri;
  }
}

async function share(uri: string, title: string) {
  if (Platform.OS === 'web') {
    window.open(uri, '_blank');
    return;
  }
  if (!(await Sharing.isAvailableAsync())) {
    Alert.alert('Tidak bisa membuka file', 'Perangkat ini tidak mendukung pratinjau file.');
    return;
  }
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: title });
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const BASE_CSS = `
  * { box-sizing: border-box; }
  body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; color: #18181B; margin: 0; padding: 40px 48px; font-size: 12px; line-height: 1.55; }
  h1 { font-size: 18px; margin: 0 0 4px; letter-spacing: -0.2px; }
  h2 { font-size: 13px; margin: 24px 0 8px; text-transform: uppercase; letter-spacing: 0.6px; color: #52525A; }
  .muted { color: #8B8B92; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th, td { text-align: left; padding: 7px 8px; border-bottom: 1px solid #E4E4E0; vertical-align: top; }
  th { font-size: 11px; color: #52525A; font-weight: 600; background: #F4F4F2; }
  td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
  .rule { height: 2px; background: #C1121F; width: 48px; margin: 14px 0 18px; }
`;

export async function openLetter(db: DB, b: Booking) {
  try {
    if (b.letter.uri?.startsWith('sb:')) {
      const url = await signedLetterUrl(b.letter.uri.slice(3));
      if (Platform.OS === 'web') window.open(url, '_blank');
      else await WebBrowser.openBrowserAsync(url);
      return;
    }
    if (b.letter.uri) {
      await share(b.letter.uri, b.letter.name);
      return;
    }
    const room = roomById(db, b.roomId);
    const building = buildingOf(db, room);
    const user = userById(db, b.userId);
    const html = `<html><head><meta charset="utf-8"><style>${BASE_CSS}
      body { padding: 64px 72px; font-size: 13px; }
      .kop { border-bottom: 2px solid #18181B; padding-bottom: 10px; margin-bottom: 28px; }
      .kop b { font-size: 15px; }
      table.data td { border: none; padding: 3px 0; }
      table.data td:first-child { width: 160px; }
    </style></head><body>
      <div class="kop"><b>${esc(b.org.toUpperCase())}</b><br/><span class="muted">Telkom University · Jl. Telekomunikasi No. 1, Bandung</span></div>
      <p>Nomor &nbsp;: ${esc(b.id)}/SP/${new Date(b.createdAt).getFullYear()}<br/>Perihal : Permohonan Peminjaman Ruangan</p>
      <p>Kepada Yth.<br/>${b.level === 'universitas' ? 'Admin Pusat / Pimpinan' : `Admin ${esc(building?.name ?? 'Gedung')}`}<br/>di tempat</p>
      <p>Dengan hormat, kami bermaksud mengajukan peminjaman ruangan untuk kegiatan berikut:</p>
      <table class="data">
        <tr><td>Nama kegiatan</td><td>: ${esc(b.title)}</td></tr>
        <tr><td>Penyelenggara</td><td>: ${esc(b.org)}</td></tr>
        <tr><td>Ruangan</td><td>: ${esc(room?.name ?? '-')}, ${esc(building?.name ?? '')}</td></tr>
        <tr><td>Hari, tanggal</td><td>: ${dateLong(b.date)}</td></tr>
        <tr><td>Waktu</td><td>: ${range(b.start, b.end)} WIB</td></tr>
        <tr><td>Jumlah peserta</td><td>: ${b.participants} orang</td></tr>
      </table>
      <p>Demikian permohonan ini kami sampaikan. Atas perhatian dan izinnya, kami ucapkan terima kasih.</p>
      <p style="margin-top:48px">Bandung, ${stamp(b.createdAt).split(' · ')[0]}<br/>Pemohon,</p>
      <p style="margin-top:56px"><b>${esc(user?.name ?? '-')}</b><br/>${esc(user?.idNumber ?? '')}</p>
    </body></html>`;
    const { uri } = await Print.printToFileAsync({ html });
    await share(uri, b.letter.name);
  } catch (e) {
    Alert.alert('Surat gagal dibuka', String(e instanceof Error ? e.message : e));
  }
}

// UC-12 unduh PDF
export async function exportRekap(db: DB, ym: string, buildingId: string | 'all') {
  try {
    const r = rekap(db, ym, buildingId);
    const scope = buildingId === 'all' ? 'Semua gedung' : db.buildings.find((b) => b.id === buildingId)?.name ?? '';
    const rows = r.bookings
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)
      .map((b) => {
        const room = roomById(db, b.roomId);
        return `<tr><td>${esc(b.id)}</td><td>${b.date.split('-').reverse().join('/')}</td><td>${range(b.start, b.end)}</td><td>${esc(room?.name ?? '-')}</td><td>${esc(b.title)}<br/><span class="muted">${esc(b.org)}</span></td><td>${b.status}</td></tr>`;
      })
      .join('');
    const html = `<html><head><meta charset="utf-8"><style>${BASE_CSS}</style></head><body>
      <h1>Rekap Penggunaan Ruangan</h1>
      <div class="muted">${monthLabel(ym)} · ${esc(scope)} · dibuat ${stamp(Date.now())}</div>
      <div class="rule"></div>
      <table>
        <tr><th>Total pengajuan</th><th>Disetujui</th><th>Ditolak</th><th>Dibatalkan</th><th>Tingkat persetujuan</th><th>Jam tersibuk</th></tr>
        <tr><td>${r.total}</td><td>${r.approved}</td><td>${r.rejected}</td><td>${r.cancelled}</td><td>${Math.round(r.approvalRate * 100)}%</td><td>${r.peakHour ? `${hm(r.peakHour.start)}–${hm(r.peakHour.end)}` : '-'}</td></tr>
      </table>
      <h2>Per gedung</h2>
      <table><tr><th>Gedung</th><th class="num">Peminjaman</th></tr>
        ${r.byBuilding.map((x) => `<tr><td>${esc(x.building.name)}</td><td class="num">${x.count}</td></tr>`).join('')}
      </table>
      <h2>Per ruangan</h2>
      <table><tr><th>Ruangan</th><th class="num">Dipakai</th><th class="num">Jam</th><th class="num">Tingkat pemakaian</th></tr>
        ${r.rooms.map((x) => `<tr><td>${esc(x.room.name)}</td><td class="num">${x.count}×</td><td class="num">${Math.round(x.minutes / 60)}</td><td class="num">${Math.round(x.utilization * 100)}%</td></tr>`).join('')}
      </table>
      <h2>Daftar pengajuan</h2>
      <table><tr><th>Nomor</th><th>Tanggal</th><th>Waktu</th><th>Ruangan</th><th>Kegiatan</th><th>Status</th></tr>${rows}</table>
    </body></html>`;
    const { uri } = await Print.printToFileAsync({ html });
    await share(uri, `Rekap ${monthLabel(ym)}`);
  } catch (e) {
    Alert.alert('Rekap gagal dibuat', String(e instanceof Error ? e.message : e));
  }
}

// UC-12 unduh Excel
export async function exportRekapExcel(db: DB, ym: string, buildingId: string | 'all') {
  try {
    const r = rekap(db, ym, buildingId);
    const scope = buildingId === 'all' ? 'Semua gedung' : (db.buildings.find((b) => b.id === buildingId)?.name ?? '');
    const STATUS_LABEL = { menunggu: 'Menunggu Persetujuan', disetujui: 'Disetujui', ditolak: 'Ditolak', dibatalkan: 'Dibatalkan' } as const;
    const data = buildXlsx([
      {
        name: 'Ringkasan',
        widths: [26, 34],
        rows: [
          ['Rekap Penggunaan Ruangan', ''],
          ['Periode', monthLabel(ym)],
          ['Gedung', scope],
          ['Total peminjaman', r.total],
          ['Tingkat pemakaian (%)', r.use],
          ['Disetujui', r.approved],
          ['Ditolak', r.rejected],
          ['Dibatalkan', r.cancelled],
          ['Dibuat', stamp(Date.now())],
        ],
      },
      {
        name: 'Per gedung',
        widths: [40, 14],
        rows: [['Gedung', 'Peminjaman'], ...r.byBuilding.map((x) => [x.building.name, x.count])],
      },
      {
        name: 'Pemakaian ruangan',
        widths: [22, 30, 10, 10, 20],
        rows: [
          ['Ruangan', 'Gedung', 'Dipakai', 'Jam', 'Tingkat pemakaian (%)'],
          ...r.rooms.map((x) => [x.room.name, buildingOf(db, x.room)?.name ?? '-', x.count, Math.round(x.minutes / 60), Math.round(x.utilization * 100)]),
        ],
      },
      {
        name: 'Daftar peminjaman',
        widths: [18, 12, 8, 8, 16, 12, 34, 26, 9, 14, 22],
        rows: [
          ['Nomor', 'Tanggal', 'Mulai', 'Selesai', 'Ruangan', 'Gedung', 'Kegiatan', 'Penyelenggara', 'Peserta', 'Tingkat', 'Status'],
          ...r.bookings
            .slice()
            .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)
            .map((b) => {
              const room = roomById(db, b.roomId);
              return [
                b.id,
                b.date.split('-').reverse().join('/'),
                hm(b.start),
                hm(b.end),
                room?.name ?? '-',
                buildingOf(db, room)?.code ?? '-',
                b.title,
                b.org,
                b.participants,
                b.level === 'universitas' ? 'Universitas' : 'Gedung/Fakultas',
                STATUS_LABEL[b.status],
              ];
            }),
        ],
      },
    ]);
    const name = `rekap-siruang-${ym}.xlsx`;
    const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    if (Platform.OS === 'web') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data as BlobPart], { type: mime }));
      a.download = name;
      a.click();
      return;
    }
    const file = new File(Paths.cache, name);
    if (file.exists) file.delete();
    file.create();
    file.writeSync(data);
    await Sharing.shareAsync(file.uri, { mimeType: mime, UTI: 'org.openxmlformats.spreadsheetml.sheet', dialogTitle: name });
  } catch (e) {
    Alert.alert('Rekap gagal dibuat', String(e instanceof Error ? e.message : e));
  }
}

