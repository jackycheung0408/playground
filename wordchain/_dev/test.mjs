// 詞語接龍測試：node wordchain/_dev/test.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const WC = require('../core.js');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('✗', m) } };
const ws = WC.WORDS.map(r => r[0]);
ok(ws.length >= 3500, '詞庫至少 3500 個：' + ws.length);
ok(new Set(ws).size == ws.length, '詞庫沒有重複');
ok(ws.every(w => w.length == 2 || w.length == 4), '只有 2 字或 4 字');
ok(WC.WORDS.every(r => /^[a-zü]+$/.test(r[1]) && /^[a-zü]+$/.test(r[2])), '每個詞都有拼音');
ok(ws.filter(w => w.length == 4).length >= 800, '成語至少 800');
const o = w => WC.info[w];
ok(WC.check(o('人生'), '生活', {}, false).ok, '生活接人生');
ok(!WC.check(o('人生'), '活動', {}, false).ok, '活動不能接人生');
ok(!WC.check(o('人生'), '生活', { 生活: 1 }, false).ok, '用過不行');
ok(!WC.check(o('人生'), '生生', {}, false).ok, '詞庫外不行');
ok(WC.check(o('公事公辦'), '辦', {}, false).ok === false, '一字不行');
ok(!WC.check(o('意見'), '面子', {}, true).ok, '同音模式也要首字對');
const hw = WC.WORDS.find(r => r[1] == o('意見').pl && r[0][0] != '見');
ok(hw && WC.check(o('意見'), hw[0], {}, true).ok && !WC.check(o('意見'), hw[0], {}, false).ok, '同音不同字：同音模式可、同字模式不可');
ok(WC.timeLimit(0) == 15 && WC.timeLimit(5) == 14 && WC.timeLimit(99) == 7, '限時');
for (let i = 0; i < 30; i++) {
  const d = new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
  const a = WC.daily(d), b = WC.daily(d);
  ok(a.start.w == b.start.w, '每日固定 ' + d);
  ok(WC.byChar[a.start.l].length >= 8, '起始詞好接 ' + d);
}
WC.extend(require('../../wordblock/words.js'));
ok(WC.check(o('人生'), '生日蛋糕', {}, false).ok || WC.lookup('停車場'), '打字認得大詞庫'); ok(WC.lookup('停車場') && WC.candidates(WC.lookup('停車場'), {}, true).length > 0, '大詞庫的詞接得下去');
let optN = 0, optFull = 0, totalLen = 0, aiHardDead = 0, aiHardN = 0;
for (let g = 0; g < 400; g++) {
  const ornd = WC.rng(g + 9001), rnd = WC.rng(g + 1), homo = g % 2 == 1, used = {};
  let prev = WC.startWord(rnd); used[prev.w] = 1; let t = 0;
  for (; t < 300; t++) {
    const c = WC.candidates(prev, used, homo);
    const opts = WC.options(prev, used, homo, ornd, t >= 3);
    ok(opts.length == 4 && new Set(opts.map(x => x.w)).size == 4, '選項 4 個不重複');
    ok(!c.length || opts.filter(x => WC.check(prev, x.w, used, homo).ok).length == 1, '有解時剛好一個正解');
    if (c.length) { optN++; if (opts.every(x => x.src || x.w[0] == prev.l || homo)) optFull++ }
    ok(opts.every(x => !x.src || !WC.lookup(x.w)), '錯別字不是真詞');
    ok(opts.every(x => !used[x.w]), '選項不含用過的');
    if (!c.length) break;
    prev = c[Math.floor(rnd() * c.length)]; used[prev.w] = 1;
    const a = WC.aiPick(prev, used, homo, t, rnd);
    if (!a) { prev = WC.startWord(rnd); if (used[prev.w]) break; used[prev.w] = 1; continue }
    ok(WC.check(prev, a.w, used, homo).ok, 'AI 接得合法');
    ok(WC.candidates(a, { ...used, [a.w]: 1 }, homo).length >= 1, 'AI 不把玩家接進死路');
    if (t >= 12) { aiHardN++; if (WC.candidates(a, { ...used, [a.w]: 1 }, homo).length <= 2) aiHardDead++ }
    prev = a; used[a.w] = 1;
  }
  totalLen += t;
}
const hard = aiHardDead / Math.max(1, aiHardN);
console.log('平均回合', (totalLen / 400).toFixed(1), '後期 AI 逼到≤2 解比例', hard.toFixed(2));
console.log('三個都是錯別字的題', (optFull / optN).toFixed(3)); ok(optFull / optN > 0.95, '選項幾乎都是同字開頭');
import fs from 'fs'; { const h = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), wb = fs.readFileSync(new URL('../../wordblock/index.html', import.meta.url), 'utf8'), sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'); const v = wb.match(/words\.js\?v=\d+/)[0]; ok(h.includes('../wordblock/' + v) && sw.includes('../wordblock/' + v), '大詞庫版本跟拼字方塊一致'); for (const f of ['words', 'core', 'app', 'defs']) ok(sw.includes('"' + h.match(new RegExp('"(' + f + '\\.js\\?v=\\d+)'))[1] + '"'), f + ' 版本 index／sw 一致') }
{ const D = require('../defs.js'), k = Object.keys(D), lic = fs.readFileSync(new URL('../moe-license.txt', import.meta.url), 'utf8'), src = fs.readFileSync(new URL('../defs.js', import.meta.url), 'utf8'), h = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'); const ver = src.match(/版本編號：(\w+)/)[1];
  ok(k.length > 3200 && k.every(w => WC.info[w] && D[w].length && D[w].every(t => t && !/_x000D_/.test(t))), '詞義 ' + k.length); ok(lic.includes(ver) && lic.includes('不得為任何修改') && h.includes(ver), '教育部出處與使用說明、版本一致') }
ok(hard > 0.15, 'AI 後期仍會挑比較難接的字');
ok(WC.validScore(0) && WC.validScore(999) && !WC.validScore(1000) && !WC.validScore(1.5), '分數範圍');
console.log(fail ? '失敗 ' + fail : '全部通過'); process.exit(fail ? 1 : 0);
