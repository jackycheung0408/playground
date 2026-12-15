// 搜尋與分享預覽：由 games.json 產生 robots.txt、sitemap.xml，並把每款遊戲頁缺的 meta 補進 <head>、首頁補 JSON-LD。
// cf-build.sh 建置時對 _site 執行；原始檔不動，所以新遊戲只要寫進 games.json（有 image、desc）就自動有。
// 遊戲頁自己寫好的標籤（life、football、town 的 og.png…）一律保留，只補缺的。
// 用法：node _dev/tools/seo.mjs <網站資料夾>          寫入＋檢查
//       node _dev/tools/seo.mjs <網站資料夾> --check  只檢查。測試見 _dev/tests/seo.test.mjs
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
export const SITE = 'https://playgroundtw.com/';
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const headOf = h => { const i = h.search(/<\/head>/i); return i < 0 ? null : h.slice(0, i) };
const clean = href => href.replace(/[?#].*$/, '');                  // chordbook/#/ → chordbook/
const fileOf = g => { const p = clean(g.href); return p.endsWith('/') ? p + 'index.html' : p };
export const urlOf = g => SITE + clean(g.href);
/** 讀某個 meta 的 content；沒有回 null */
export function meta(html, key) {
  const head = headOf(html) || '';
  const tag = (head.match(/<meta\b[^>]*>/gi) || []).find(t => new RegExp(`(?:name|property)=(["'])${key}\\1`, 'i').test(t));
  const m = tag && tag.match(/content=(["'])([\s\S]*?)\1/i); return m ? m[2] : null;
}
export function inject(html, g) {
  if (headOf(html) == null) throw new Error(g.id + ' 的頁面沒有 </head>');
  const add = [], url = urlOf(g), desc = meta(html, 'description') || g.desc || g.line;
  const need = (k, v, attr = 'property') => { if (!meta(html, k)) add.push(`<meta ${attr}="${k}" content="${esc(v)}">`) };
  if (!/<title>[^<]+<\/title>/i.test(headOf(html))) add.push(`<title>${esc(g.name)}｜Playground</title>`);
  if (!meta(html, 'description')) add.push(`<meta name="description" content="${esc(g.desc || g.line)}">`);
  if (!/<link[^>]+rel=["']?canonical/i.test(headOf(html))) add.push(`<link rel="canonical" href="${url}">`);
  const ownImg = meta(html, 'og:image');
  need('og:type', 'website'); need('og:site_name', 'Playground'); need('og:locale', 'zh_TW'); need('og:url', url);
  need('og:title', `${g.name}｜${g.line || 'Playground'}`);
  if (!meta(html, 'og:description')) add.push(`<meta property="og:description" content="${meta(html, 'description') ? desc.replace(/"/g, '&quot;') : esc(desc)}">`);
  need('og:image', SITE + g.image);
  if (!ownImg) { need('og:image:width', 360); need('og:image:height', 360); need('og:image:alt', g.name + '的遊戲畫面') }
  need('twitter:card', 'summary', 'name');   // 封面是正方形，用小圖卡；自備橫圖的頁面自己寫 summary_large_image
  return add.length ? html.replace(/<\/head>/i, () => add.join('\n') + '\n</head>') : html;
}
export function home(html, games) {
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebSite', '@id': SITE + '#site', url: SITE, name: 'Playground', inLanguage: 'zh-Hant-TW', description: `免費手機網頁小遊戲，共 ${games.length} 款，打開就能玩。` },
    { '@type': 'ItemList', name: 'Playground 全部遊戲', numberOfItems: games.length, itemListElement: games.map((g, i) => ({ '@type': 'ListItem', position: i + 1,
      item: { '@type': 'VideoGame', name: g.name, url: urlOf(g), image: SITE + g.image, description: g.desc || g.line, gamePlatform: 'Web browser', inLanguage: 'zh-Hant-TW' } })) }] };
  // < 轉成跳脫字元，說明文字裡就算有 </script> 也不會截斷
  html = html.replace(/<script type="application\/ld\+json" id="pg-ld">[\s\S]*?<\/script>\n?/, '').replace(/<\/head>/i, () => `<script type="application/ld+json" id="pg-ld">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n</head>`);
  if (!/rel="canonical"/.test(html)) html = html.replace(/<\/head>/i, () => `<link rel="canonical" href="${SITE}">\n</head>`);
  // 首頁卡片是 JS 畫的；給不跑 JS 的搜尋引擎一份純連結
  if (!html.includes('id="pg-links"')) html = html.replace(/<\/body>/i, () => `<noscript><ul id="pg-links">${games.map(g => `<li><a href="${esc(clean(g.href))}">${esc(g.name)}</a> ${esc(g.line || '')}</li>`).join('')}</ul></noscript>\n</body>`);
  return html;
}
export const sitemap = games => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
  [{ u: SITE, d: games.map(g => g.added).sort().pop() }, ...games.map(g => ({ u: urlOf(g) }))].map(x => `<url><loc>${esc(x.u)}</loc>${x.d ? `<lastmod>${x.d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;
export const robots = () => `User-agent: *\nAllow: /\nDisallow: /move.html\n\nSitemap: ${SITE}sitemap.xml\n`;

export function build(dir) {
  const games = JSON.parse(fs.readFileSync(path.join(dir, 'games.json'), 'utf8'));
  for (const g of games) { const f = path.join(dir, fileOf(g)), h = fs.readFileSync(f, 'utf8'), n = inject(h, g); if (n !== h) fs.writeFileSync(f, n) }
  const hp = path.join(dir, 'index.html'); fs.writeFileSync(hp, home(fs.readFileSync(hp, 'utf8'), games));
  fs.writeFileSync(path.join(dir, 'sitemap.xml'), sitemap(games)); fs.writeFileSync(path.join(dir, 'robots.txt'), robots());
}
/** 檢查建好的網站；回傳問題清單（空＝全過） */
export function check(dir) {
  const bad = [], read = f => { try { return fs.readFileSync(path.join(dir, f), 'utf8') } catch (e) { bad.push('沒有 ' + f); return '' } };
  const games = JSON.parse(read('games.json') || '[]'), map = read('sitemap.xml'), ids = new Set();
  if (!read('robots.txt').includes(SITE + 'sitemap.xml')) bad.push('robots.txt 沒指到 sitemap');
  for (const g of games) {
    const h = read(fileOf(g)), no = m => bad.push(`${g.id}：${m}`);
    if (ids.has(g.id)) no('代號重複'); ids.add(g.id);
    if (!g.line || !g.desc || !g.image) no('games.json 缺 line／desc／image');
    if (!map.includes(`<loc>${urlOf(g)}</loc>`)) no('不在 sitemap');
    if (!h) continue;
    if (!/<title>[^<]+<\/title>/i.test(headOf(h) || '')) no('缺 title');
    for (const k of ['description', 'og:title', 'og:description', 'og:image', 'og:url', 'twitter:card']) if (!meta(h, k)) no('缺 ' + k);
    if (meta(h, 'og:url') !== urlOf(g)) no('og:url 不是 ' + urlOf(g));
    const img = meta(h, 'og:image') || '';
    if (!img.startsWith(SITE)) no('og:image 要用 ' + SITE + '…'); else if (!fs.existsSync(path.join(dir, img.slice(SITE.length).replace(/\?.*$/, '')))) no('og:image 檔案不存在 ' + img);
    for (const k of ['og:title', 'og:image', 'og:url', 'description']) if ((headOf(h).match(new RegExp(`<meta[^>]+(?:name|property)=["']${k}["']`, 'gi')) || []).length > 1) no(k + ' 重複');
  }
  const ld = (read('index.html').match(/id="pg-ld">([\s\S]*?)<\/script>/) || [])[1];
  try { const list = JSON.parse(ld)['@graph'].find(x => x['@type'] === 'ItemList'); if (list.itemListElement.length !== games.length) bad.push('首頁 ItemList 數量不對') } catch (e) { bad.push('首頁 JSON-LD 壞了或沒有') }
  return { bad, n: games.length };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2]; if (!dir) { console.error('用法：node _dev/tools/seo.mjs <網站資料夾> [--check]'); process.exit(2) }
  if (process.argv[3] !== '--check') build(dir);
  const r = check(dir); r.bad.forEach(x => console.error('❌ ' + x));
  console.log(r.bad.length ? `seo：${r.bad.length} 個問題` : `seo：${r.n} 款遊戲的 meta、sitemap、JSON-LD 都齊`); process.exit(r.bad.length ? 1 : 0);
}
