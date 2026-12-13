// UC-10 kirim salinan notifikasi ke email / WhatsApp
type Env = { get(key: string): string | undefined };
type Notif = { idNotifikasi: number; idPengguna: number; nomorPengajuan: string; jenis: string; pesan: string; kanal: string };
type Pengguna = { nama: string; email: string };
type Peminjam = { noTelepon: string; kanalNotifikasi: 'Email' | 'WhatsApp' };

const MAKS_PERCOBAAN = 3;
const waktuJakarta = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 19).replace('T', ' ');
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

// project baru pakai SUPABASE_SECRET_KEYS, project lama SUPABASE_SERVICE_ROLE_KEY
function secretKey(env: Env) {
  try {
    const keys = JSON.parse(env.get('SUPABASE_SECRET_KEYS') ?? '{}');
    if (keys.default) return keys.default as string;
  } catch {}
  return env.get('SUPABASE_SERVICE_ROLE_KEY');
}

export async function handle(req: Request, env: Env, http: typeof fetch = fetch): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'Gunakan POST' }, 405);
  const secret = env.get('NOTIFY_WEBHOOK_SECRET');
  if (!secret || req.headers.get('x-webhook-secret') !== secret) return json({ error: 'Tidak berwenang' }, 401);

  const payload = await req.json().catch(() => null);
  if (payload?.type !== 'INSERT' || payload?.table !== 'Notifikasi' || !payload?.record) return json({ dilewati: 'bukan notifikasi baru' });
  const n = payload.record as Notif;
  if (n.kanal !== 'Aplikasi') return json({ dilewati: 'salinan kanal ' + n.kanal });

  const base = env.get('SUPABASE_URL');
  const key = secretKey(env);
  if (!base || !key) return json({ error: 'SUPABASE_URL / secret key tidak ada' }, 500);
  const headers: Record<string, string> = key.startsWith('sb_')
    ? { apikey: key, 'Content-Type': 'application/json' }
    : { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  const rest = async <T,>(path: string, init?: RequestInit): Promise<T> => {
    const r = await http(`${base}/rest/v1/${path}`, { ...init, headers: { ...headers, ...(init?.headers ?? {}) } });
    if (!r.ok) throw new Error(`${path}: ${r.status} ${await r.text()}`);
    return (r.status === 204 ? null : await r.json()) as T;
  };

  const [pengguna] = await rest<Pengguna[]>(`Pengguna?idPengguna=eq.${n.idPengguna}&select=nama,email`);
  if (!pengguna) return json({ dilewati: 'pengguna tidak ditemukan' });
  if (/@admin(gedung|pusat)\.telkomuniversity\.ac\.id$/i.test(pengguna.email)) return json({ dilewati: 'akun admin cukup notifikasi di aplikasi' });
  const [peminjam] = await rest<Peminjam[]>(`Peminjam?idPengguna=eq.${n.idPengguna}&select=noTelepon,kanalNotifikasi`);
  const kanal = peminjam?.kanalNotifikasi === 'WhatsApp' && peminjam.noTelepon ? 'WhatsApp' : 'Email';

  const [salinan] = await rest<{ idNotifikasi: number }[]>('Notifikasi', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ idPengguna: n.idPengguna, nomorPengajuan: n.nomorPengajuan, jenis: n.jenis, pesan: n.pesan, kanal, statusKirim: 'Menunggu', jumlahPercobaan: 0, statusBaca: true }),
  });

  const [judul, ...isi] = n.pesan.split('\n');
  const teks = `${isi.join('\n')}\n\nNomor pengajuan: ${n.nomorPengajuan}\nBuka aplikasi SI-RUANG untuk detailnya.`;

  const kirim = async (): Promise<string | null> => {
    if (kanal === 'Email') {
      const resendKey = env.get('RESEND_API_KEY');
      if (!resendKey) return 'RESEND_API_KEY belum diatur';
      const r = await http('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: env.get('NOTIFY_FROM') ?? 'SI-RUANG <onboarding@resend.dev>', to: [pengguna.email], subject: `SI-RUANG: ${judul}`, text: `Halo ${pengguna.nama},\n\n${teks}` }),
      }).catch((e) => ({ ok: false, status: String(e) }) as const);
      return r.ok ? null : `Email gagal (${r.status})`;
    }
    const fonnte = env.get('FONNTE_TOKEN');
    if (!fonnte) return 'FONNTE_TOKEN belum diatur';
    const r = await http('https://api.fonnte.com/send', {
      method: 'POST',
      headers: { Authorization: fonnte, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ target: peminjam!.noTelepon, message: `*SI-RUANG · ${judul}*\n${teks}`, countryCode: '62' }).toString(),
    }).catch(() => null);
    if (!r) return 'WhatsApp gagal (koneksi)';
    // Fonnte tetap balas 200 walau gagal, cek field status
    const hasil = await r.json().catch(() => null);
    return r.ok && hasil?.status === true ? null : `WhatsApp gagal (${hasil?.reason ?? r.status})`;
  };

  let percobaan = 0;
  let galat: string | null = 'belum dicoba';
  while (percobaan < MAKS_PERCOBAAN && galat) {
    percobaan++;
    galat = await kirim();
    if (galat && /belum diatur/.test(galat)) break;
  }

  await rest(`Notifikasi?idNotifikasi=eq.${salinan.idNotifikasi}`, {
    method: 'PATCH',
    body: JSON.stringify({ statusKirim: galat ? 'Gagal' : 'Terkirim', jumlahPercobaan: percobaan, waktuKirim: galat ? null : waktuJakarta() }),
  });
  if (galat) {
    await rest('LogSistem', { method: 'POST', body: JSON.stringify({ idNotifikasi: salinan.idNotifikasi, keterangan: `${galat} setelah ${percobaan} percobaan` }) });
  }
  return json({ kanal, status: galat ? 'Gagal' : 'Terkirim', percobaan, keterangan: galat });
}

declare const Deno: { env: Env; serve(handler: (req: Request) => Response | Promise<Response>): void } | undefined;
if (typeof Deno !== 'undefined') Deno.serve((req) => handle(req, Deno!.env));
