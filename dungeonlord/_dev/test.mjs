// node dungeonlord/_dev/test.mjs：地圖連通、擺放規則、勇者 AI（選路、拆陷阱）、技能、遺物、機器人平衡
import { createRequire } from 'module'; const G = createRequire(import.meta.url)('../core.js');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('✗', m) } };
const runWave = (st, cap = 3000) => { G.startWave(st); let g = 0; while (st.phase == 'fight' && g++ < cap) G.tick(st); return g };
// 地圖：入口到王座連通，至少兩條不重疊的分岔
{ const st = G.newRun('m'); const r = G.route(st); ok(r[r.length - 1] == G.THRONE, '路線沒到王座'); ok(r.length >= 10, '路線太短 ' + r.length);
  // 把預設路線第 5 格用石魔像擋住（很貴），路線應改道
  const mid = r[5]; st.gold = 9999; st.wave = 6; ok(G.place(st, 'golem', mid), '放不下石魔像'); st.wave = 0;
  for (let k = 0; k < 3; k++) G.upgrade(st, mid);
  const r2 = G.route(st, ['mage', 'cleric', 'mage']); ok(!r2.includes(mid), '謹慎隊伍沒繞開魔像'); }
// 擺放
{ const st = G.newRun('p'); ok(!G.place(st, 'spike', G.SPAWN), '入口不能放'); ok(!G.place(st, 'spike', G.THRONE), '王座不能放'); ok(!G.place(st, 'spike', 0), '牆上不能放陷阱');
  const slot = G.ROOMSLOT.indexOf(true); st.wave = 5; ok(G.place(st, 'altar', slot), '牆邊可蓋房間'); st.wave = 0;
  const f = G.route(st)[3]; ok(G.place(st, 'spike', f), '走道可放'); ok(!G.place(st, 'slime', f), '同格不能疊');
  const g = st.gold; ok(G.upgrade(st, f), '升級'); ok(st.items[f].lv == 2 && st.gold < g, '升級沒扣錢'); const g2 = st.gold; ok(G.sell(st, f), '賣'); ok(st.gold > g2 && !st.items[f], '賣沒退錢');
  ok(!G.place(st, 'golem', f), '石魔像第 1 波不該解鎖'); }
// 盜賊會拆陷阱；拆掉後陷阱變已知
{ const st = G.newRun('r'); st.next = ['rogue']; const r = G.route(st); const t = r[4]; G.place(st, 'spike', t); runWave(st);
  ok(st.items[t].off || st.items[t].known, '盜賊沒拆也沒觸發'); ok(st.items[t].known, '陷阱應變已知'); }
// 隱藏陷阱觸發後變已知，下一波會納入選路
{ const st = G.newRun('k'); st.next = ['warrior']; const r = G.route(st); G.place(st, 'spike', r[3]); runWave(st); ok(st.items[r[3]].known, '戰士踩到沒變已知'); }
// 勇者走到王座扣血；全部擋下不扣
{ const st = G.newRun('t'); runWave(st); ok(st.lord < 20, '沒防守卻沒扣血'); ok(st.offer && st.offer.length == 3, '要有三選一'); ok(!G.startWave(st), '沒選遺物不能開戰'); G.pickRelic(st, 0); ok(G.startWave(st), '選完可開戰') }
// 技能
{ const st = G.newRun('s'); G.startWave(st); for (let k = 0; k < 30; k++) G.tick(st); const h = st.heroes[0]; const hp = h.hp;
  ok(G.cast(st, 0, G.heroTile(h)), '落石'); ok(h.hp < hp, '落石沒傷害'); ok(!G.cast(st, 0, G.heroTile(h)), '冷卻中還能放');
  ok(G.cast(st, 1), '咆哮'); ok(st.heroes.every(x => x.gone || x.stun > 0), '咆哮沒暈');
  const empty = G.route(st).find(i => i != G.SPAWN && i != G.THRONE && !st.items[i] && !st.heroes.some(x => G.heroTile(x) == i)); ok(G.cast(st, 2, empty), '召喚'); ok(st.items[empty] && st.items[empty].temp, '召喚沒出現');
  let g = 0; while (st.phase == 'fight' && g++ < 3000) G.tick(st); ok(!Object.values(st.items).some(x => x.temp), '暫時骷髏沒清掉') }
// 遺物
{ const st = G.newRun('x'); runWave(st); st.offer = [G.RELICS.find(r => r.id == 'blood')]; const m = st.lordMax; G.pickRelic(st, 0); ok(st.lordMax == m + 6, '血之契約') }

// ---------- 機器人：沿預測路線擺怪擋路＋陷阱，升級，會放技能 ----------
export function bot(seed, smart, o) {
  const st = G.newRun(seed, o); let guard = 0;
  while (!st.over && guard++ < 60) {
    if (st.offer) { const pref = ['blood', 'heal', 'sharp', 'tough', 'fury', 'bones', 'wrath']; let n = st.offer.findIndex(r => pref.includes(r.id) && (r.id != 'heal' || st.lord < st.lordMax - 6)); G.pickRelic(st, Math.max(0, n)) }
    // 建造：在所有可能路線的共同咽喉（靠近王座）放怪，路線上放陷阱
    const r = G.route(st), rr = r.slice(1, -1).reverse();
    const plan = smart ? ['skel', 'spike', 'frost', 'slime', 'archer', 'flame', 'poison', 'golem', 'pit'] : ['spike', 'slime'];
    for (let pass = 0; pass < 30; pass++) {
      let did = false;
      for (const k of plan) { if (!G.unlocked(st, k)) continue; const d = G.DEF[k]; const spot = rr.find(i => G.canPlace(st, k, i) && (d.t == 'mon' ? Object.values(st.items).filter(x => G.DEF[x.k].t == 'mon').length < 2 + st.wave / 2 : true)); if (spot != null && G.place(st, k, spot)) did = true }
      if (!did) { const up = Object.values(st.items).filter(x => x.lv < 3).sort((a, b) => G.upCost(st, a) - G.upCost(st, b))[0]; if (up && G.upgrade(st, up.i)) did = true }
      if (!did) break;
    }
    G.startWave(st); let g = 0;
    while (st.phase == 'fight' && g++ < 3000) {
      G.tick(st); if (!smart) continue;
      const live = st.heroes.filter(h => !h.gone);
      if (st.cd[0] <= 0 && live.length >= 2) { const t = G.heroTile(live[0]); if (live.filter(h => G.cheb(G.heroTile(h), t) <= 1).length >= 2) G.cast(st, 0, t) }
      if (st.cd[1] <= 0 && live.some(h => G.cheb(G.heroTile(h), G.THRONE) <= 2)) G.cast(st, 1);
    }
    ok(g < 3000, '一波卡住');
  }
  return st;
}
if (!process.env.DL_LIB) {
for (const smart of [false, true]) { let wv = 0, sc = 0, mx = 0; const n = 40;
  for (let s = 0; s < n; s++) { const st = bot('b' + s, smart); wv += st.wave; sc += G.score(st); mx = Math.max(mx, st.wave); ok(G.score(st) >= 0 && G.score(st) <= G.SCORE_MAX, '分數範圍') }
  console.log(smart ? '聰明機器人' : '笨機器人', '平均撐到第', (wv / n).toFixed(1), '波，最多', mx, '平均分', Math.round(sc / n));
  if (smart) { ok(wv / n >= 9, '太難'); ok(wv / n <= 24, '太簡單') } else ok(wv / n < 12, '笨機器人撐太久') }

// 隨機：每張地圖連通、沒死路、路長與走道數接近原圖；同種子同結果；10 個種子至少 8 種開局；不連續同一種狀況；平常日不變
G.MAPS.forEach((m, k) => { G.setMap(k); const D = G.field(G.newRun('z', { map: k }), G.partyMind([])).D; let walk = 0; for (let i = 0; i < G.N; i++) if (G.WALK[i]) { walk++; ok(D[i] < Infinity, '地圖 ' + k + ' 不連通'); if (i != G.SPAWN && i != G.THRONE) ok(G.NB[i].filter(j => G.WALK[j]).length >= 2, '地圖 ' + k + ' 死路 ' + i) }
  const r = G.route(G.newRun('z', { map: k })); ok(r.length >= 13 && r.length <= 19, '路長 ' + k + ' ' + r.length); ok(walk >= 44 && walk <= 54, '走道數 ' + k) });
{ const a = G.newRun('q1', { free: true }), b = G.newRun('q1', { free: true }); ok(a.map == b.map && a.tw.id == b.tw.id && a.next.join() == b.next.join(), '同種子同開局'); const x = bot('q1', true, { free: true }), y = bot('q1', true, { free: true }); ok(G.score(x) == G.score(y) && x.wave == y.wave, '同種子同結果') }
{ const op = new Set(); for (let i = 0; i < 10; i++) { const s = G.newRun('o' + i, { free: true }); op.add(s.map + s.tw.id) } ok(op.size >= 8, '10 個種子開局 ' + op.size) }
{ const n = {}; for (let i = 0; i < 1400; i++) { const last = G.TWISTS[i % 7].id, s = G.newRun('w' + i, { free: true, last }); ok(s.tw.id != last, '連續同一種'); n[s.tw.id] = (n[s.tw.id] || 0) + 1 } ok(n.normal > 230 && n.normal < 480, '平常日比例 ' + n.normal); ok(Object.keys(n).length == 7, '七種都會出') }
{ const s = G.newRun('b3'); ok(s.map == 0 && s.tw.id == 'normal', '沒帶 free 就是原圖平常日') }
for (const t of G.TWISTS) { const s = bot('t' + t.id, true, { free: true, tw: t.id }); ok(s.over && s.wave >= 2 && G.score(s) <= G.SCORE_MAX, t.id + ' 打不完') }
for (let k = 0; k < G.MAPS.length; k++) { let wv = 0; for (let i = 0; i < 12; i++) wv += bot('m' + i, true, { map: k }).wave; wv /= 12; ok(wv >= 9 && wv <= 24, '地圖 ' + k + ' 平均波數 ' + wv.toFixed(1)); console.log('地圖', k, '聰明機器人平均', wv.toFixed(1), '波') }
}
if (!process.env.DL_LIB) { console.log(fail ? `失敗 ${fail}` : '全部通過'); process.exit(fail ? 1 : 0); }
