// node squad/_dev/test.mjs：戰鬥規則＋機器人玩家打整局
import assert from 'assert'; import { SQ, play } from './bot.mjs';
const run = (s, n, f = () => ({})) => { for (let i = 0; i < n; i++) SQ.step(s, f(i, s)) };
const until = (s, cond, f, max = 60 * 400) => { let i = 0; while (!cond(s) && i++ < max) SQ.step(s, f(i, s)); assert(cond(s), '等不到：' + cond + '，停在 ' + s.phase) };
const god = (i, s) => { s.hp = 100; if (s.rb) s.rb.hp = 100; const f = s.boss || s.foes[0], d = f ? f.x - s.p.x : 99; return s.phase === 'robo' ? { r: 1, atk: i % 9 === 0 } : { r: d > 30, l: d < -30, atk: i % 9 === 0 } };
// 六人、每人四招（第四招在空中放）都放得出來、能量會扣、能量不夠放不出來
assert.equal(SQ.HEROES.length, 6); for (let h = 0; h < 6; h++) for (const k of ['n', 'u', 'd', 'j']) { const s = SQ.newGame({ seed: 1 }); until(s, s => s.foes.length, god); s.hero = h; s.en = 100; s.hp = 50; s.p.act = null; s.p.stun = 0; s.p.y = k === 'j' ? 40 : 0; s.p.vy = 0; const f0 = s.foes[0], hp0 = f0.hp = f0.max = 400; const far = ['cards', 'beads', 'ram'].includes(SQ.HEROES[h].s[k]) ? 60 : 34; s.foes = [f0]; f0.st = 'rest'; f0.t = 9; s.p.x = 150; s.p.f = 1; f0.x = s.p.x + far; f0.y = 0; f0.k = 'grunt'; f0.h = 40; f0.vx = f0.vy = 0; const o = { sp: 1, u: k === 'u', d: k === 'd' }; SQ.step(s, o); const id = SQ.HEROES[h].s[k]; assert.equal(s.p.act.id, id); assert.equal(s.en, 100 - SQ.SP[id].cost); run(s, 80); if (id === 'heal' || id === 'aid') assert(s.hp > 50); else assert(f0.hp < hp0, id + ' 打不到人'); s.p.y = 0; s.en = 5; s.p.act = null; s.p.stun = 0; SQ.step(s, o); assert(!s.p.act || s.p.act.k !== 'sp', id) }
assert.equal(new Set(SQ.HEROES.flatMap(h => Object.values(h.s))).size, 24); assert(Object.values(SQ.SP).every(q => q.n.length <= 4), '招式名要放得進按鈕');
// 選隊：只在選的三個人之間換；選錯的資料退回紅黃藍
{ const s = SQ.newGame({ seed: 1, team: [5, 3, 4] }); assert.equal(s.hero, 5); run(s, 70); const seen = []; for (let i = 0; i < 3; i++) { SQ.step(s, { sw: 1 }); seen.push(s.hero); run(s, 40) } assert.deepEqual(seen, [3, 4, 5]); for (const t of [[1, 1, 2], [0, 9, 1], 'x', [0, 1]]) assert.deepEqual([...SQ.newGame({ seed: 1, team: t }).team], [0, 1, 2]) }
// 八種道具：走過去就拿，效果對；沒撿會消失；打雜兵會掉、打魔王會從天上掉
{ const get = (k, f) => { const s = SQ.newGame({ seed: 1 }); run(s, 90); s.hp = 50; s.en = 10; s.p.inv = 9; if (f) f(s); s.items = [{ k, x: s.p.x, y: 0, vy: 0, t: 1 }]; SQ.step(s, {}); assert.equal(s.items.length, 0, k); return s };
  assert.equal(get('bento').hp, 70); assert(get('coffee').en >= 50); assert(get('tonic').pow > 7); assert(get('card').fast > 9); { let b; const s = get('bonus', s => { b = s.score }); assert(s.score >= b + 2000) } { let b; const s = get('alarm', s => { b = s.time }); assert(s.time > b + 7) }
  { const s = get('memo', s => { s.foes[0].hp = s.foes[0].max = 90 }); assert(s.foes[0].hp < 70) }
  { const s = get('brolly'); s.p.inv = 0; const h = s.hp; s.shots.push({ k: 'junk', x: s.p.x, y: 24, vx: 0, vy: 0, dmg: 9, r: 8, t: 0 }); SQ.step(s, {}); assert.equal(s.hp, h); assert.equal(s.guard, 0) }
  const s = SQ.newGame({ seed: 1 }); SQ.drop(s, 300, 0, 'bento'); run(s, 60 * 11, () => ({ l: 1 })); assert(!s.items.some(q => q.k === 'bento' && q.x === 300));
  let n = 0; play({ seed: 3, max: 400, stop: s => { n = Math.max(n, s.got || 0) } }); assert(n >= 2, '整局幾乎撿不到道具') }
// 新三人隊也打得過，不比原本三人難
{ const r = Array.from({ length: 9 }, (_, i) => play({ seed: i + 1, react: .5, miss: .75, team: [3, 4, 5] }).s.cleared).sort((a, b) => a - b); assert(r[4] >= 3, '新三人太弱 ' + r[4]) }
// 換人、快衝無敵
{ const s = SQ.newGame({ seed: 1 }); run(s, 70); SQ.step(s, { sw: 1 }); assert.equal(s.hero, 1); s.p.inv = 0; for (const o of [{ r: 1 }, {}, { r: 1 }]) SQ.step(s, o); assert(s.p.dash > 0); s.shots.push({ k: 'junk', x: s.p.x + 6, y: 24, vx: 0, vy: 0, dmg: 9, r: 8, t: 0 }); run(s, 3); assert.equal(s.hp, 100) }
// 魔王沒血 → 連按兩下換人才放終結技；不按會站起來；連按 → 變大 → 機器人 → 必殺 → 過關
{ const s = SQ.newGame({ seed: 2 }); until(s, s => s.phase === 'stun', god); run(s, 60, i => ({ sw: i === 0 })); assert.equal(s.phase, 'stun', '按一下不算'); until(s, s => s.phase === 'boss', () => ({})); assert(s.boss.hp > 0); until(s, s => s.phase === 'stun', god); run(s, 20, i => ({ sw: i % 10 === 0 })); assert.equal(s.phase, 'fin');
  until(s, s => s.phase === 'robo', () => ({})); until(s, s => s.phase === 'rstun', god); run(s, 30); SQ.step(s, { sp: 1 }); assert.equal(s.phase, 'rfin'); until(s, s => s.stage === 1, () => ({})); assert.equal(s.cleared, 1, '練習也進下一關') }
// 防禦：抓準時機不扣血還會暈，一直按著只減傷，沒防扣最多
{ const go = gd => { const s = SQ.newGame({ seed: 3 }); until(s, s => s.phase === 'stun', god); run(s, 20, i => ({ sw: i % 10 === 0 })); until(s, s => s.phase === 'robo', () => ({})); until(s, s => s.gb.st === 'wind' && s.gb.t < .12, () => ({ gd: gd === 'hold' })); run(s, 14, () => ({ gd: !!gd })); return s }; const p = go('just'), h = go('hold'), n = go(0); assert.equal(p.rb.hp, 100); assert.equal(p.gb.st, 'dizzy'); assert(h.rb.hp === 100 && n.rb.hp < 100) }
// 時間到扣一次機會；三次用完結束
{ const s = SQ.newGame({ seed: 4 }); until(s, s => s.phase === 'boss', god); s.time = 0; SQ.step(s, {}); assert.equal(s.lives, 2); assert(s.time > 60); s.lives = 1; s.time = 0; SQ.step(s, {}); assert.equal(s.phase, 'over'); assert.equal(s.why, 'time') }
// 小怪不會在場外出招（曾經躲在畫面外一直丟東西）
play({ seed: 5, max: 200, stop: s => { for (const f of s.foes) if (f.st === 'wind') assert(f.x > s.x0 + 5 && f.x < s.x0 + SQ.ARENA - 5, '場外出招 ' + f.k) } });
// 每關單獨都過得了；同種子結果相同
for (let i = 0; i < 7; i++) { let ok = 0; for (let k = 1; k <= 6; k++) ok += play({ seed: k, stage: i, free: false, react: .3, miss: .2, max: 500 }).s.cleared > 0 ? 1 : 0; assert(ok >= 4, `第 ${i + 1} 關 6 次只過 ${ok}`) }
assert.equal(play({ seed: 9, max: 300 }).s.score, play({ seed: 9, max: 300 }).s.score);
// 難度：新手機器人至少過 3 關，熟手也不會打不完
const med = (react, miss) => Array.from({ length: 15 }, (_, i) => play({ seed: i + 1, react, miss }).s).sort((a, b) => a.cleared - b.cleared); const lo = med(.5, .75), hi = med(.25, .1);
assert(lo[7].cleared >= 3, '新手太難：' + lo[7].cleared); assert(hi[14].phase === 'over' && hi[14].score < 5e6); console.log(`squad ok：新手中位過 ${lo[7].cleared} 關、熟手 ${hi[7].cleared} 關、最高 ${hi[14].score} 分`);
// 原作流程：固定場地，戰鬥員一直湧出，時間條滿才換魔王；打倒戰鬥員 1000／丟東西的 1200
{ const s = SQ.newGame({ seed: 7 }); assert.equal(s.phase, 'walk'); run(s, 60 * 6); assert(s.foes.length > 0 && s.foes.length <= SQ.MOB_MAX); assert.equal(s.boss, null);
  until(s, s => s.phase !== 'walk', god); assert(s.t >= SQ.MOB_T); assert(s.kills > 3, '戰鬥員應該打不只一波');
  const g = SQ.newGame({ seed: 7 }); run(g, 200); const f = g.foes[0], b = g.score; f.k = 'grunt'; f.hp = 1; g.p.x = f.x - 20; g.p.f = 1; f.fr = 9; for (let i = 0; i < 30 && f.hp > 0; i++) SQ.step(g, { atk: i === 0 }); assert(g.score - b >= 1000) }
// 能量全滿放終結技＝特大一擊、分數多
{ const a = SQ.newGame({ seed: 2 }), c = SQ.newGame({ seed: 2 }); for (const s of [a, c]) until(s, s => s.phase === 'stun', god); a.en = 100; c.en = 10; for (const s of [a, c]) { const b = s.score; run(s, 20, i => ({ sw: i % 10 === 0 })); s.d = s.score - b } assert(a.finMax && !c.finMax && a.d > c.d) }
console.log('squad 原作規則 ok');
// 時間條滿就一定換魔王（站著不動也不會卡在戰鬥員時段）
{ const s = SQ.newGame({ seed: 1, free: true }); let i = 0; while (s.phase === 'walk' && i++ < 60 * 40) { s.hp = 100; SQ.step(s, {}) } assert.notEqual(s.phase, 'walk', '戰鬥員時段卡住'); assert.equal(s.foes.length, 0) }
// 自由模式打完一關會進下一關
{ const s = SQ.newGame({ seed: 3, free: true }); until(s, s => s.stage === 1 && s.phase === 'walk', (i, s) => { if (s.phase === 'stun') return { sw: i % 10 === 0 }; if (s.phase === 'rstun') return { sp: i % 30 === 0 }; return god(i, s) }, 60 * 900) }
console.log('squad 關卡銜接 ok');
// 隨機關卡：第 1 關從簡單的抽、最後固定加班大魔王、中間打散；選關照原順序；同種子相同；10 種子至少 8 種開局
{ const N = SQ.STAGES.length, open = new Set();
  for (let k = 1; k <= 10; k++) { const s = SQ.newGame({ seed: k, free: true }); assert([0, 1].includes(s.order[0])); assert.equal(s.order[N - 1], N - 1); assert.equal(new Set(s.order).size, N);
    const t = SQ.newGame({ seed: k, free: true }); assert.deepEqual([...t.order], [...s.order]); assert.equal(t.tw.id, s.tw.id); assert.deepEqual([...t.mix], [...s.mix]); open.add(s.order.join() + s.tw.id + s.mix.slice(0, 4).join()) }
  assert(open.size >= 8, '開局太像：' + open.size);
  assert.deepEqual([...SQ.newGame({ seed: 3, stage: 2 }).order], SQ.STAGES.map((_, i) => i)); assert.equal(SQ.newGame({ seed: 3, stage: 2 }).tw.id, 'normal');
  for (let k = 1; k <= 40; k++) assert.notEqual(SQ.newGame({ seed: k, free: true, last: 'rush' }).tw.id, 'rush', '連兩局同狀況');
  const c = {}; for (let k = 1; k <= 400; k++) { const id = SQ.newGame({ seed: k, free: true }).tw.id; c[id] = (c[id] || 0) + 1 } assert(c.normal > 60 && c.normal < 150, '平常日比例 ' + c.normal); assert.equal(Object.keys(c).length, SQ.TW.length);
  // 魔王血量跟著第幾關，不跟哪一隻
  const a = SQ.newGame({ seed: 1, free: true, twist: 'normal' }); until(a, s => s.phase === 'boss', god); assert.equal(Math.round(a.boss.max), SQ.STAGES[0].hp) }
// 每種狀況都打得完，分數中位數在平常日的 0.75～1.3 倍，不超過上限
{ const { table } = await import('./twist.mjs'); for (const r of table(20)) { assert(r.rlo >= .75 && r.rlo <= 1.3 && r.rhi >= .75 && r.rhi <= 1.3, `${r.n} 分數比例 ${r.rlo.toFixed(2)}／${r.rhi.toFixed(2)}`); assert(r.c1 >= 19, r.n + ' 第 1 關太難'); assert(r.max < 5e6) } }
console.log('squad 隨機關卡＋本局狀況 ok');
