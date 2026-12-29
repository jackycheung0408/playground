// node squad/_dev/test.mjs：戰鬥規則＋機器人玩家打整局
import assert from 'assert'; import { SQ, play } from './bot.mjs';
const run = (s, n, f = () => ({})) => { for (let i = 0; i < n; i++) SQ.step(s, f(i, s)) };
const until = (s, cond, f, max = 60 * 400) => { let i = 0; while (!cond(s) && i++ < max) SQ.step(s, f(i, s)); assert(cond(s), '等不到：' + cond + '，停在 ' + s.phase) };
const god = (i, s) => { s.hp = 100; if (s.rb) s.rb.hp = 100; const f = s.boss || s.foes[0], d = f ? f.x - s.p.x : 99; return s.phase === 'robo' ? { r: 1, atk: i % 9 === 0 } : { r: d > 30, l: d < -30, atk: i % 9 === 0 } };
// 三人九招都放得出來、能量會扣、能量不夠放不出來
for (let h = 0; h < 3; h++) for (const k of ['n', 'u', 'd']) { const s = SQ.newGame({ seed: 1 }); until(s, s => s.foes.length, god); s.hero = h; s.en = 100; s.hp = 50; s.p.act = null; s.p.stun = 0; const o = { sp: 1, u: k === 'u', d: k === 'd' }; SQ.step(s, o); const id = SQ.HEROES[h].s[k]; assert.equal(s.p.act.id, id); assert.equal(s.en, 100 - SQ.SP[id].cost); run(s, 80); if (id === 'heal') assert(s.hp > 50); s.en = 5; s.p.act = null; s.p.stun = 0; SQ.step(s, o); assert(!s.p.act || s.p.act.k !== 'sp', id) }
assert.equal(new Set(SQ.HEROES.flatMap(h => Object.values(h.s))).size, 9);
// 換人、快衝無敵
{ const s = SQ.newGame({ seed: 1 }); run(s, 70); SQ.step(s, { sw: 1 }); assert.equal(s.hero, 1); s.p.inv = 0; for (const o of [{ r: 1 }, {}, { r: 1 }]) SQ.step(s, o); assert(s.p.dash > 0); s.shots.push({ k: 'junk', x: s.p.x + 6, y: 24, vx: 0, vy: 0, dmg: 9, r: 8, t: 0 }); run(s, 3); assert.equal(s.hp, 100) }
// 魔王沒血 → 連按兩下換人才放終結技；不按會站起來；連按 → 變大 → 機器人 → 必殺 → 過關
{ const s = SQ.newGame({ seed: 2 }); until(s, s => s.phase === 'stun', god); run(s, 60, i => ({ sw: i === 0 })); assert.equal(s.phase, 'stun', '按一下不算'); until(s, s => s.phase === 'boss', () => ({})); assert(s.boss.hp > 0); until(s, s => s.phase === 'stun', god); run(s, 20, i => ({ sw: i % 10 === 0 })); assert.equal(s.phase, 'fin');
  until(s, s => s.phase === 'robo', () => ({})); until(s, s => s.phase === 'rstun', god); run(s, 30); SQ.step(s, { sp: 1 }); assert.equal(s.phase, 'rfin'); until(s, s => s.phase === 'over', () => ({})); assert(s.win) }
// 防禦：抓準時機不扣血還會暈，一直按著只減傷，沒防扣最多
{ const go = gd => { const s = SQ.newGame({ seed: 3 }); until(s, s => s.phase === 'stun', god); run(s, 20, i => ({ sw: i % 10 === 0 })); until(s, s => s.phase === 'robo', () => ({})); until(s, s => s.gb.st === 'wind' && s.gb.t < .12, () => ({ gd: gd === 'hold' })); run(s, 14, () => ({ gd: !!gd })); return s }; const p = go('just'), h = go('hold'), n = go(0); assert.equal(p.rb.hp, 100); assert.equal(p.gb.st, 'dizzy'); assert(h.rb.hp < 100 && h.rb.hp > n.rb.hp) }
// 時間到扣一次機會；三次用完結束
{ const s = SQ.newGame({ seed: 4 }); until(s, s => s.phase === 'boss', god); s.time = 0; SQ.step(s, {}); assert.equal(s.lives, 2); assert(s.time > 60); s.lives = 1; s.time = 0; SQ.step(s, {}); assert.equal(s.phase, 'over'); assert.equal(s.why, 'time') }
// 小怪不會在場外出招（曾經躲在畫面外一直丟東西）
play({ seed: 5, max: 200, stop: s => { for (const f of s.foes) if (f.st === 'wind') assert(f.x > s.x0 + 5 && f.x < s.x0 + SQ.ARENA - 5, '場外出招 ' + f.k) } });
// 每關單獨都過得了；同種子結果相同
for (let i = 0; i < 7; i++) { let ok = 0; for (let k = 1; k <= 6; k++) ok += play({ seed: k, stage: i, free: false, react: .3, miss: .2, max: 500 }).s.win ? 1 : 0; assert(ok >= 4, `第 ${i + 1} 關 6 次只過 ${ok}`) }
assert.equal(play({ seed: 9, max: 300 }).s.score, play({ seed: 9, max: 300 }).s.score);
// 難度：新手機器人至少過 3 關，熟手也不會打不完
const med = (react, miss) => Array.from({ length: 15 }, (_, i) => play({ seed: i + 1, react, miss }).s).sort((a, b) => a.cleared - b.cleared); const lo = med(.5, .75), hi = med(.25, .1);
assert(lo[7].cleared >= 3, '新手太難：' + lo[7].cleared); assert(hi[14].phase === 'over' && hi[14].score < 5e6); console.log(`squad ok：新手中位過 ${lo[7].cleared} 關、熟手 ${hi[7].cleared} 關、最高 ${hi[14].score} 分`);
