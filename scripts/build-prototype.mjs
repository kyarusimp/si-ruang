// Bikin prototipe HTML satu file (npm run prototype)
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(process.argv[2] ?? join(ROOT, '..', 'prototype', 'Prototipe_SI-RUANG.html'));
const TMP = mkdtempSync(join(tmpdir(), 'siruang-web-'));

console.log('Mengekspor aplikasi untuk web...');
execFileSync('npx', ['expo', 'export', '-p', 'web', '--output-dir', TMP, '--clear'], {
  cwd: ROOT,
  stdio: ['ignore', 'ignore', 'inherit'],
  env: { ...process.env, SIRUANG_PROTOTYPE: '1', EXPO_PUBLIC_SUPABASE_URL: '', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '', EXPO_PUBLIC_SUPABASE_ANON_KEY: '' },
});

const jsDir = join(TMP, '_expo', 'static', 'js', 'web');
const bundles = readdirSync(jsDir).filter((f) => f.endsWith('.js'));
if (bundles.length !== 1) throw new Error(`Diharapkan 1 bundle, ternyata ${bundles.length}: ${bundles.join(', ')}`);
let js = readFileSync(join(jsDir, bundles[0]), 'utf8');

const MIME = { '.ttf': 'font/ttf', '.otf': 'font/otf', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml' };
let assets = 0;
js = js.replace(/m\.exports="(\/assets\/[^"]+)"/g, (whole, p) => {
  const mime = MIME[extname(p).toLowerCase()];
  if (!mime) return whole;
  assets++;
  return `m.exports="data:${mime};base64,${readFileSync(join(TMP, p)).toString('base64')}"`;
});

const swaps = [
  ['{pathname:n,search:o,hash:s}=window.location', '{pathname:n,search:o,hash:s}=__SR.loc'],
  ['window.location?.href', '__SR.loc?.href'],
  ['window.location.href', '__SR.loc.href'],
  ['window.location.origin', '__SR.loc.origin'],
  ['window.history.pushState(', '__SR.hist.pushState('],
  ['window.history.replaceState(', '__SR.hist.replaceState('],
];
for (const [from, to] of swaps) {
  const n = js.split(from).length - 1;
  if (!n) throw new Error(`Pola tidak ditemukan di bundle: ${from}`);
  js = js.split(from).join(to);
}

const shim = `
(function () {
  var BASE = 'https://si-ruang.app';
  var start = window.__SR_START || location.hash;
  var path = /^#\\//.test(start) ? start.slice(1) : '/';
  function abs(u) { return new URL(u == null ? path : String(u), BASE + path); }
  var loc = {
    get href() { return BASE + path; },
    set href(v) { var u = abs(v); if (u.origin === BASE) { path = u.pathname + u.search + u.hash; } else { window.open(u.href, '_blank'); } },
    get origin() { return BASE; },
    get pathname() { return abs().pathname; },
    get search() { return abs().search; },
    get hash() { return abs().hash; },
  };
  function wrap(kind) {
    return function (state, title, url) {
      if (url != null) { var u = abs(url); path = u.pathname + u.search + u.hash; }
      var s = Object.assign({}, state || {}, { __vp: path });
      history[kind](s, title || '');
    };
  }
  window.addEventListener('popstate', function (e) { if (e.state && e.state.__vp) path = e.state.__vp; }, true);
  window.__SR = { loc: loc, hist: { pushState: wrap('pushState'), replaceState: wrap('replaceState') } };
  try { window.localStorage.getItem('__siruang'); } catch (e) {
    var mem = {};
    var ls = {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
      setItem: function (k, v) { mem[k] = String(v); },
      removeItem: function (k) { delete mem[k]; },
      clear: function () { mem = {}; },
      key: function (i) { var ks = Object.keys(mem); return i < ks.length ? ks[i] : null; },
      get length() { return Object.keys(mem).length; },
    };
    try { Object.defineProperty(window, 'localStorage', { value: ls, configurable: true }); } catch (e2) {}
  }
  window.__SR_INSETS = { top: 50, bottom: 16, left: 0, right: 0 };
})();`;

const appHtml = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{height:100%;margin:0}body{overflow:hidden;background:#F4F4F4}#root{display:flex;height:100%;flex:1}</style>
<script>${shim}</script></head><body><div id="root"></div><script>${js.replace(/<\/script/gi, '<\\/script')}</script></body></html>`;

const appB64 = Buffer.from(appHtml, 'utf8').toString('base64');

const page = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Prototipe SI-RUANG</title>
<style>
  :root { --bg:#F4F4F4; --ink:#1C1C1C; --ink2:#474747; --muted:#6B6B6B; --line:#E3E3E3; --brand:#A8282F; --card:#FFFFFF; --phone:#111111; }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) { --bg:#141414; --ink:#F1F1F1; --ink2:#CFCFCF; --muted:#9B9B9B; --line:#2E2E2E; --card:#1E1E1E; --phone:#000000; }
  }
  :root[data-theme="dark"] { --bg:#141414; --ink:#F1F1F1; --ink2:#CFCFCF; --muted:#9B9B9B; --line:#2E2E2E; --card:#1E1E1E; --phone:#000000; }
  * { box-sizing:border-box; }
  html,body { margin:0; height:100%; }
  body { background:var(--bg); color:var(--ink); font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; }
  .wrap { display:flex; gap:48px; align-items:center; justify-content:center; min-height:100%; padding:32px 16px; }
  aside { width:320px; flex:none; }
  h1 { font-size:26px; margin:0 0 8px; letter-spacing:-.01em; }
  p { color:var(--ink2); margin:0 0 16px; }
  h2 { font-size:12px; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); margin:24px 0 8px; }
  table { width:100%; border-collapse:collapse; font-size:14px; }
  td { padding:6px 0; border-bottom:1px solid var(--line); vertical-align:top; }
  td:first-child { color:var(--muted); width:42%; padding-right:8px; }
  code { font:13px ui-monospace,SFMono-Regular,Menlo,monospace; background:var(--card); border:1px solid var(--line); border-radius:6px; padding:1px 6px; }
  button { font:inherit; font-weight:600; border-radius:12px; padding:10px 16px; cursor:pointer; border:1px solid var(--line); background:var(--card); color:var(--ink); }
  button.primary { background:var(--brand); border-color:var(--brand); color:#fff; }
  .actions { display:flex; gap:8px; margin-top:20px; }
  .phone { width:414px; height:868px; flex:none; border-radius:56px; background:var(--phone); padding:12px; box-shadow:0 20px 60px rgba(0,0,0,.18); transform-origin:center; }
  .phone iframe { width:390px; height:844px; border:0; border-radius:44px; background:var(--bg); display:block; }
  .note { font-size:13px; color:var(--muted); margin-top:16px; }
  @media (max-width: 820px) {
    .wrap { flex-direction:column; gap:24px; padding:16px; }
    aside { width:100%; max-width:414px; }
  }
  @media (max-width: 440px) {
    .phone { width:100%; height:auto; border-radius:0; padding:0; background:none; box-shadow:none; }
    .phone iframe { width:100%; height:calc(100vh - 32px); border-radius:16px; }
  }
</style>
</head>
<body>
<div class="wrap">
  <aside>
    <h1>SI-RUANG</h1>
    <p>Prototipe aplikasi peminjaman ruangan Telkom University. Isinya aplikasi yang sama dengan versi HP, berjalan dengan data contoh, jadi semua tombol dan alur bisa dicoba.</p>
    <p>Di layar masuk, pilih akun lewat <b>Akses cepat</b>, atau ketik email dan password di bawah.</p>
    <h2>Akun contoh</h2>
    <table>
      <tr><td>Mahasiswa</td><td>Kesya Tesalonika</td></tr>
      <tr><td>Dosen</td><td>Iwan Abadi</td></tr>
      <tr><td>Admin Gedung</td><td>Admin GKU, TULT, FIF, dan lainnya</td></tr>
      <tr><td>Admin Pusat</td><td>Pimpinan</td></tr>
      <tr><td>Password</td><td><code>siruang2026</code></td></tr>
    </table>
    <div class="actions">
      <button class="primary" id="restart">Mulai ulang</button>
      <button id="reset">Reset data contoh</button>
    </div>
    <p class="note">Perubahan (pengajuan, persetujuan, data ruangan) tersimpan di browser ini saja. Tanggal dan jam mengikuti waktu sekarang.</p>
  </aside>
  <div class="phone" id="phone"><iframe id="app" title="Aplikasi SI-RUANG"></iframe></div>
</div>
<script id="app-src" type="text/plain">${appB64}</script>
<script>
(function () {
  var html = new TextDecoder().decode(Uint8Array.from(atob(document.getElementById('app-src').textContent.trim()), function (c) { return c.charCodeAt(0); }));
  var frame = document.getElementById('app');
  function boot() {
    var start = '<script>window.__SR_START=' + JSON.stringify(location.hash) + ';<\\/script>';
    frame.srcdoc = html.replace('<head>', '<head>' + start) + '<!-- ' + Date.now() + ' -->';
  }
  function store(fn) { try { fn(window.localStorage); } catch (e) {} }
  document.getElementById('restart').onclick = function () { store(function (s) { s.removeItem('siruang.session'); }); boot(); };
  document.getElementById('reset').onclick = function () {
    if (!confirm('Hapus semua perubahan dan kembalikan data contoh?')) return;
    store(function (s) { s.removeItem('siruang.db'); s.removeItem('siruang.session'); });
    boot();
  };
  var phone = document.getElementById('phone');
  function fit() {
    if (window.innerWidth <= 440) { phone.style.transform = ''; return; }
    var k = Math.min(1, (window.innerHeight - 32) / 868);
    phone.style.transform = k < 1 ? 'scale(' + k + ')' : '';
    phone.style.margin = k < 1 ? (-(868 * (1 - k)) / 2) + 'px ' + (-(414 * (1 - k)) / 2) + 'px' : '';
  }
  window.addEventListener('resize', fit); fit();
  boot();
})();
</script>
</body>
</html>
`;

writeFileSync(OUT, page);
rmSync(TMP, { recursive: true, force: true });
console.log(`Selesai: ${OUT} (${(page.length / 1024 / 1024).toFixed(1)} MB, ${assets} aset)`);
