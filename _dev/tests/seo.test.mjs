// 搜尋與分享預覽測試：把首頁、games.json、封面與每款遊戲頁複製到暫存資料夾，跑一次 seo.mjs 再檢查。漏掉會擋推送。
import fs from 'fs'; import os from 'os'; import path from 'path'; import assert from 'assert';
import { build, check, inject, meta, home } from '../tools/seo.mjs';
const root = decodeURIComponent(new URL('../../', import.meta.url).pathname), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pgseo-'));
try {
  const games = JSON.parse(fs.readFileSync(root + 'games.json', 'utf8'));
  const cp = f => { if (!fs.existsSync(root + f)) return; fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.copyFileSync(root + f, path.join(tmp, f)) };
  ['index.html', 'games.json'].forEach(cp); fs.cpSync(root + 'covers', tmp + '/covers', { recursive: true });
  for (const g of games) { const d = g.href.replace(/[?#].*$/, ''); cp(d + 'index.html');
    const img = meta(fs.readFileSync(root + d + 'index.html', 'utf8'), 'og:image'); if (img) cp(img.replace('https://playgroundtw.com/', '').replace(/\?.*$/, '')) }
  build(tmp); const r = check(tmp); assert.deepEqual(r.bad, [], '\n' + r.bad.join('\n'));
  // 有遊戲資料夾卻沒進 games.json（就不會進 sitemap）；trip-fuk27、trip 是刻意不列的行程頁
  const ids = new Set(games.map(g => g.href.split('/')[0]));
  const lost = fs.readdirSync(root).filter(d => !/^[_.]/.test(d) && d !== 'covers' && d !== 'trip-fuk27' && d !== 'trip' && d !== 'node_modules' && fs.existsSync(root + d + '/index.html') && !ids.has(d));
  assert.deepEqual(lost, [], '這些資料夾沒寫進 games.json：' + lost);
  // 再跑一次結果不變
  const a = fs.readFileSync(tmp + '/goldfish/index.html', 'utf8'), b = fs.readFileSync(tmp + '/index.html', 'utf8'); build(tmp);
  assert.equal(fs.readFileSync(tmp + '/goldfish/index.html', 'utf8'), a); assert.equal(fs.readFileSync(tmp + '/index.html', 'utf8').length, b.length);
  // 自己寫好的不覆蓋、特殊字元有跳脫、漏掉抓得到
  const g = { id: 'x', name: 'A"<b>', line: '$& 玩', desc: 'd</script>', href: 'x/', image: 'covers/x.webp', added: '2026-01-01' };
  const h = inject('<head><title>t</title><meta property="og:title" content="自己的"></head>', g);
  assert.equal(meta(h, 'og:title'), '自己的'); assert(h.includes('A&quot;&lt;b&gt;的遊戲畫面'));
  assert.equal(meta(inject('<head></head>', g), 'og:title'), 'A&quot;&lt;b&gt;｜$&amp; 玩');
  assert.equal((home('<head></head><body></body>', [g]).match(/<\/script>/g) || []).length, 1);
  fs.writeFileSync(tmp + '/goldfish/index.html', '<head><title>x</title></head>'); assert(check(tmp).bad.some(x => x.startsWith('goldfish：缺 og:image')));
  assert(/seo\.mjs _site/.test(fs.readFileSync(root + '_dev/tools/cf-build.sh', 'utf8')), 'cf-build.sh 沒跑 seo.mjs');
  console.log(`seo：${games.length} 款遊戲 meta／sitemap／JSON-LD ✅ 全部通過`);
} finally { fs.rmSync(tmp, { recursive: true, force: true }) }
