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
let totalLen = 0, aiHardDead = 0, aiHardN = 0;
for (let g = 0; g < 200; g++) {
  const rnd = WC.rng(g + 1), homo = g % 2 == 1, used = {};
  let prev = WC.startWord(rnd); used[prev.w] = 1; let t = 0;
  for (; t < 300; t++) {
    const c = WC.candidates(prev, used, homo);
    const opts = WC.options(prev, used, homo, rnd);
    ok(opts.length == 4 && new Set(opts.map(x => x.w)).size == 4, '選項 4 個不重複');
    ok(!c.length || opts.some(x => WC.check(prev, x.w, used, homo).ok), '有解時選項含正解');
    ok(opts.every(x => !used[x.w]), '選項不含用過的');
    if (!c.length) break;
    prev = c[Math.floor(rnd() * c.length)]; used[prev.w] = 1;
    const a = WC.aiPick(prev, used, homo, t, rnd);
    if (!a) { prev = WC.startWord(rnd); if (used[prev.w]) break; used[prev.w] = 1; continue }
    ok(WC.check(prev, a.w, used, homo).ok, 'AI 接得合法');
    if (t >= 12) { aiHardN++; if (WC.candidates(a, { ...used, [a.w]: 1 }, homo).length <= 2) aiHardDead++ }
    prev = a; used[a.w] = 1;
  }
  totalLen += t;
}
const hard = aiHardDead / Math.max(1, aiHardN);
console.log('平均回合', (totalLen / 200).toFixed(1), '後期 AI 逼到≤2 解比例', hard.toFixed(2));
ok(hard > 0.5, 'AI 後期會故意接難接的字');
ok(WC.validScore(0) && WC.validScore(999) && !WC.validScore(1000) && !WC.validScore(1.5), '分數範圍');
console.log(fail ? '失敗 ' + fail : '全部通過'); process.exit(fail ? 1 : 0);
