// 全站離線核心：node _dev/tests/sw.test.mjs
import fs from 'fs'; import path from 'path'; import vm from 'vm';
let bad = 0; const ok = (c, m) => { if (!c) { console.log('✗ ' + m); bad++ } };
const core = fs.readFileSync('pg-sw-core.js', 'utf8');
function boot(src, loc = 'https://x.test/g/sw.js') {
  const L = {}, store = new Map(), fx = { net: true, calls: [] };
  const cache = { addAll: async a => { fx.added = a }, put: async (r, res) => { store.set(r.url, res) } };
  const caches = { open: async () => cache, keys: async () => fx.keys || [], delete: async k => { (fx.deleted = fx.deleted || []).push(k) },
    match: async r => store.get(typeof r == 'string' ? new URL(r, loc).href : r.url) };
  const self = { addEventListener: (t, f) => { L[t] = f }, skipWaiting() { }, clients: { claim() { } }, caches };
  const ctx = { self, caches, location: { origin: 'https://x.test' }, URL, Promise, RegExp,
    importScripts: () => vm.runInContext(core, ctx),
    fetch: async r => { fx.calls.push(r.url); if (!fx.net) throw new Error('offline'); return { ok: true, clone() { return this } } } };
  vm.createContext(ctx); vm.runInContext(src, ctx); return { L, fx, store };
}
const run = async (b, url, method = 'GET') => { let p; const e = { request: { url, method }, respondWith: x => { p = x }, waitUntil: x => { p = x } };
  b.L.fetch(e); return p && await p };
// 1) 核心行為
{
  const b = boot('const C="g-v2",SHELL=["./","a.js"];importScripts("x");');
  let w; b.L.install({ waitUntil: x => { w = x } }); await w; ok(b.fx.added.join() == './,a.js', 'install 預載 SHELL');
  b.fx.keys = ['g-v1', 'g-v2', 'other-v1']; b.L.activate({ waitUntil: x => { w = x } }); await w;
  ok(b.fx.deleted.join() == 'g-v1', '只刪自己家的舊版快取：' + b.fx.deleted);
  ok(await run(b, 'https://x.test/g/a.js') && b.store.has('https://x.test/g/a.js'), '同網域：抓到就存');
  b.fx.net = false; ok(await run(b, 'https://x.test/g/a.js'), '斷線：用快取');
  ok(await run(b, 'https://x.test/g/nope.js') === undefined, '斷線且沒存過：不炸（undefined）');
  b.fx.net = true; b.fx.calls.length = 0;
  ok(await run(b, 'https://abc.supabase.co/rest') === undefined && !b.fx.calls.length, 'Supabase 不攔');
  ok(await run(b, 'https://x.test/g/a.js', 'POST') === undefined, 'POST 不攔');
  ok(await run(b, 'https://cdn.jsdelivr.net/f.woff2'), '字型 CDN：快取優先'); b.fx.calls.length = 0;
  await run(b, 'https://cdn.jsdelivr.net/f.woff2'); ok(!b.fx.calls.length, '字型第二次不再連網');
  ok(await run(b, 'https://evil.example/x.js') === undefined, '其他網域不攔');
}
{ const b = boot('const C="g-v2",SHELL=[];const PGSW_HOSTS=/cdnjs\\.cloudflare\\.com/;importScripts("x");');
  ok(await run(b, 'https://cdnjs.cloudflare.com/a.js'), 'PGSW_HOSTS 可加網域'); }
// 2) 每款 sw.js：格式、SHELL 檔案存在
const skip = new Set(['town', 'chordbook']); let n = 0;
for (const g of fs.readdirSync('.').filter(d => fs.existsSync(d + '/sw.js') && !skip.has(d))) {
  const t = fs.readFileSync(g + '/sw.js', 'utf8'); n++;
  ok(/^const C="[a-z0-9]+-v\d+",SHELL=\[/m.test(t), g + ': C／SHELL 格式');
  ok(t.includes('importScripts("../pg-sw-core.js")'), g + ': 沒引用共用核心');
  ok(!/addEventListener/.test(t), g + ': 不該再自己寫事件');
  const m = t.match(/SHELL=(\[[^\]]*\])/); if (!m) continue;
  for (const f of JSON.parse(m[1])) { if (/^https?:/.test(f)) continue; const p = path.join(g, f.split('?')[0]); ok(fs.existsSync(p) || f == './', g + ': SHELL 檔不存在 ' + f) }
  boot(t); // 能跑起來
}
console.log(bad ? `✗ ${bad} 項失敗` : `離線核心：全過（${n} 款）`); process.exit(bad ? 1 : 0);
