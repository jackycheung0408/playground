// node brawl/_dev/test.mjs：規則＋機器人玩家
import assert from 'assert'; import '../core.js'; const B = globalThis.BR;
const run = (S, n) => { for (let i = 0; i < n; i++) B.step(S) };
// 空場：只有我和一個木頭人
function duel(hero = 'feng', foe = 'zei') { const S = B.newGame({ seed: 4, hero }); S.f = [S.me]; S.items = []; S.pj = []; const o = B.fighter(S, foe, 1, S.me.x + 40, S.me.z); o.face = -1; o.input = B.IN0(); return [S, S.me, o] }
const tap = (S, f, k, n = 1) => { B.press(f, k, 1); B.step(S); B.press(f, k, 0); run(S, n) };
// 角色：8 個可選、每人 4 招；雜兵四種、老大兩個
assert.equal(B.HEROES.length, 8); for (const h of B.HEROES) { const n = B.CH[h].sk.length; assert.equal(n, 4, h); assert(B.CH[h].sk.every(q => q.n.length <= 3), '招式名要放得進按鈕') } assert(B.CH.zei && B.CH.gong && B.CH.shou && B.CH.pang && B.CH.wang.big && B.CH.er.big);
// 打兩拳會暈，暈了再打是重拳把人打倒
{ const [S, me, o] = duel(); tap(S, me, 'A', 8); assert(o.hp < o.hpMax); assert.equal(o.st, 'hurt'); tap(S, me, 'A', 9); assert.equal(o.st, 'dizzy'); run(S, 8); tap(S, me, 'A', 14); assert(['fall', 'lie'].includes(o.st), o.st) }
// 擋：正面打只扣一成
{ const [S, me, o] = duel(); tap(S, o, 'D', 0); const h = o.hp; tap(S, me, 'A', 10); assert(h - o.hp <= 2 && h - o.hp > 0) }
// 放招：防＋前＋攻 用掉氣、射出飛彈；氣不夠放不出來
{ const [S, me, o] = duel(); o.x = me.x + 200; const mp = me.mp; B.press(me, 'D', 1); B.step(S); B.press(me, 'D', 0); B.press(me, 'r', 1); B.step(S); B.press(me, 'A', 1); B.step(S); B.press(me, 'A', 0); B.press(me, 'r', 0); assert.equal(me.st, 'sk'); assert.equal(me.mp < mp, true); run(S, 30); assert(o.hp < o.hpMax, '氣功彈打中'); me.mp = 0; assert(!B.cast(S, me, 0)) }
// 每個角色每招都放得出來、打得到人
for (const h of B.HEROES) B.CH[h].sk.forEach((q, i) => { const [S, me, o] = duel(h); if (q.type === 'buff') { me.hp = 200; me.pot = 200; me.mp = 500; assert(B.cast(S, me, i)); run(S, 10); assert(me.buf); assert(!q.buf.heal || me.hp >= 200 + q.buf.heal); run(S, 300); assert(!me.buf, '加持會結束'); return } if (q.type === 'call') { o.x = me.x + 150; me.mp = 500; assert(B.cast(S, me, i)); run(S, 12); assert.equal(S.f.filter(f => f.ttl && f.team === 0).length, 2); run(S, 150); assert(o.hp < o.hpMax, '小弟會幫忙打'); run(S, 300); assert(!S.f.some(f => f.ttl), '小弟時間到會走'); return } o.x = me.x + (q.type === 'ball' || q.type === 'wave' || q.type === 'field' ? 120 : 40); me.mp = 500; assert(B.cast(S, me, i)); run(S, 60); assert(o.hp < o.hpMax, h + ' ' + q.n) });
// 冰彈凍住
{ const [S, me, o] = duel('bing'); o.x = me.x + 100; me.mp = 500; B.cast(S, me, 0); for (let i = 0; i < 30 && o.st !== 'frozen'; i++) B.step(S); assert.equal(o.st, 'frozen') }
{ const [S, me, o] = duel('bing'); o.x = me.x + 100; o.hp = 5; B.cast(S, me, 0); run(S, 160); assert(!S.f.includes(o), '被冰彈打死也要倒下消失') }
// 抓：走進暈眩的人（剛出完拳 5 格內不抓，免得連打變成抓）；方向＋攻 摔出去
{ const [S, me, o] = duel('xiong'); tap(S, me, 'A', 8); tap(S, me, 'A', 9); assert.equal(o.st, 'dizzy'); run(S, 14); o.x = me.x + 20; o.z = me.z; B.press(me, 'r', 1); B.step(S); assert.equal(me.st, 'grab'); B.press(me, 'A', 1); B.step(S); B.press(me, 'A', 0); B.press(me, 'r', 0); assert.equal(o.st, 'thrown'); run(S, 40); assert(['lie', 'rise', 'stand'].includes(o.st)) }
// 跑步：跑步攻擊把人打倒；跳踢
{ const [S, me, o] = duel(); o.x = me.x + 160; me.input.run = me.input.runH = 1; B.press(me, 'r', 1); run(S, 8); B.press(me, 'A', 1); B.step(S); B.press(me, 'A', 0); B.press(me, 'r', 0); me.input.run = me.input.runH = 0; run(S, 20); assert(o.hp < o.hpMax) }
// 撿木棍打人；喝牛奶回血、喝酒回氣
{ const [S, me, o] = duel(); o.x = me.x + 60; S.items.push({ k: 'stick', x: me.x, z: me.z, y: 0, vy: 0 }); tap(S, me, 'A', 2); assert.equal(me.hold, 'stick'); tap(S, me, 'A', 14); assert(o.hp <= o.hpMax - 30) }
{ const [S, me, o] = duel(); S.items.push({ k: 'milk', x: me.x, z: me.z, y: 0, vy: 0 }); tap(S, me, 'A', 2); assert.equal(me.st, 'atk', '敵人就在旁邊時先打人'); assert(S.items.length) }
{ const [S, me, o] = duel(); o.x = me.x + 200; me.hp = 200; me.pot = 300; S.items.push({ k: 'milk', x: me.x, z: me.z, y: 0, vy: 0 }); tap(S, me, 'A', 110); assert(me.hp > 280); me.mp = 0; S.items.push({ k: 'beer', x: me.x, z: me.z, y: 0, vy: 0 }); tap(S, me, 'A', 110); assert(me.mp > 400) }
// 重鍵：重踢一下就暈、破防；跑步滑鏟；空中下踩；踩倒地的人
{ const [S, me, o] = duel(); tap(S, me, 'H', 12); assert.equal(o.st, 'dizzy'); const [T, m2, o2] = duel(); B.press(o2, 'D', 1); B.step(T); tap(T, m2, 'H', 12); assert(o2.hp < o2.hpMax - 20, '重踢破防') }
{ const [S, me, o] = duel(); o.x = me.x + 190; me.input.run = me.input.runH = 1; B.press(me, 'r', 1); run(S, 6); assert.equal(me.st, 'run'); B.press(me, 'H', 1); B.step(S); assert.equal(me.atk, B.ATK.slide); run(S, 16); assert(o.hp < o.hpMax, '滑鏟') }
{ const [S, me, o] = duel(); tap(S, me, 'J', 5); tap(S, me, 'H', 25); assert(o.hp < o.hpMax, '空中下踩'); assert(!me.jh) }
{ const [S, me, o] = duel(); o.st = 'lie'; o.t = 0; o.input = B.IN0(); tap(S, me, 'H', 10); assert(o.hp < o.hpMax, '踩倒地的人'); assert(['lie', 'rise'].includes(o.st)) }
// 新道具：板凳打、拖鞋和鞭炮用丟的、雞排補血、提神飲加持、紅包加分
{ const give = k => { const [S, me, o] = duel(); o.x = me.x + 130; me.hp = me.pot = 200; S.items.push({ k, x: me.x, z: me.z, y: 0, vy: 0 }); const sc = S.score; tap(S, me, 'A', 2); return [S, me, o, sc] };
  { const [S, me, o] = give('stool'); assert.equal(me.hold, 'stool'); o.x = me.x + 50; tap(S, me, 'A', 14); assert(o.hp < o.hpMax - 40) }
  { const [S, me, o] = give('slip'); tap(S, me, 'A', 25); assert(o.hp < o.hpMax); assert(!me.hold); assert(S.items.some(q => q.k === 'slip'), '拖鞋可以再撿') }
  { const [S, me, o] = give('bomb'); tap(S, me, 'A', 30); assert(o.hp < o.hpMax - 50 || o.ko); assert(!S.items.length) }
  { const [S, me] = give('chick'); run(S, 50); assert(me.hp > 400) } { const [S, me] = give('boost'); assert(me.buf && me.buf.pw > 1) } { const [S, me, o, sc] = give('gold'); assert(S.score >= sc + 200) } }
// 飛拖鞋會飛回來、打兩次
{ const [S, me, o] = duel('ma'); o.x = me.x + 90; o.hp = o.hpMax = 500; B.cast(S, me, 0); let n = 0, h = o.hp; for (let i = 0; i < 60; i++) { B.step(S); if (o.hp < h) { n++; h = o.hp } } assert(n >= 1); assert(!S.pj.length) }
// 氣會自己回；暗紅血會慢慢回
{ const [S, me] = duel(); S.f = [me]; me.mp = 100; me.hp = 400; me.pot = 450; run(S, 90); assert(me.mp >= 130); assert(me.hp > 400 && me.hp <= 450) }
// 闖關：清光一波 → 往右走 → 下一波；第 5 波有魔王；打完換第 2 關
{ const S = B.newGame({ seed: 1 }); assert.equal(S.wave, 1); for (const f of S.f) if (f !== S.me) { f.hp = 0; f.dead = 1 } run(S, 2); assert(S.go); S.me.x = S.x0 + B.VIEW + 130; run(S, 2); assert.equal(S.wave, 2); for (let w = 2; w < 5; w++) { for (const f of S.f) if (f !== S.me) f.dead = 1; run(S, 2); S.me.x = S.x0 + B.VIEW + 130; run(S, 2) } assert.equal(S.wave, 5); assert(S.f.some(f => f.ch === 'wang')); for (const f of S.f) if (f !== S.me) f.dead = 1; run(S, 2); S.me.x = S.x0 + B.VIEW + 130; run(S, 2); assert.equal(S.stage, 2) }
// 死了就結束
{ const S = B.newGame({ seed: 2 }); S.me.hp = 1; const e = S.f[1]; e.x = S.me.x + 30; e.z = S.me.z; e.ai = null; e.face = -1; e.input = B.IN0(); tap(S, e, 'A', 100); assert(S.over) }
// 操作輔助（只給玩家）：前後沒對齊、背對、有點距離也打得到；搖桿往反方向推就不搶；按住攻會連打到倒；推方向＋防＝翻滾；推到底會跑；氣功彈會往目標偏
{ const [S, me, o] = duel(); o.x = me.x + 80; o.z = me.z + 40; tap(S, me, 'A', 10); assert(o.hp < o.hpMax, '前後沒對齊也要打得到') }
{ const [S, me, o] = duel(); o.x = me.x - 60; tap(S, me, 'A', 10); assert(o.hp < o.hpMax && me.face === -1, '自動轉身') }
{ const [S, me, o] = duel(); o.x = me.x - 60; B.press(me, 'r', 1); tap(S, me, 'A', 10); assert(o.hp === o.hpMax && me.face === 1, '推反方向不搶') }
{ const [S, me, o] = duel(); B.press(me, 'A', 1); let k = 0; for (let i = 0; i < 60; i++) { B.step(S); if (o.st === 'fall') k = 1 } assert(k, '按住攻會打倒') }
{ const [S, me] = duel(); B.press(me, 'r', 1); B.press(me, 'D', 1); B.step(S); assert.equal(me.st, 'roll') }
{ const [S, me, o] = duel(); o.x = me.x + 400; me.input.full = 1; B.press(me, 'r', 1); run(S, 14); assert.equal(me.st, 'run'); B.press(me, 'r', 0); run(S, 2); assert.equal(me.st, 'stand') }
{ const [S, me, o] = duel(); o.x = me.x + 220; o.z = me.z + 50; B.cast(S, me, 0); run(S, 40); assert(o.hp < o.hpMax, '氣功彈瞄準') }
// ---------- 機器人玩家 ----------
{ const S = B.newGame({ seed: 1, hero: B.HEROES[0] }), I = S.me.input; I.A = 1; B.step(S); if (S.me.st !== 'atk') throw Error('應該在出拳'); I.sk = 0; let c = 0; for (let i = 0; i < 15; i++) { B.step(S); if (S.me.st === 'sk') c = 1 } if (!c) throw Error('出拳途中按招式被吃掉'); if (S.me.mp > 460) throw Error('放招沒扣氣') }
function bot(seed, hero, lvl, maxS = 1500) { const S = B.newGame({ seed, hero }); S.me.ai = { lvl, cd: 0 }; let n = 0; while (!S.over && n++ < maxS * 30) { B.step(S); if (S.go) { S.me.ai.cd = 1; S.me.input.r = 1 } } return S }
const prog = S => (S.stage - 1) * 5 + S.wave, lo = [], hi = [];
for (let i = 0; i < 12; i++) { lo.push(bot(i + 1, B.HEROES[i % 8], 1)); hi.push(bot(i + 1, B.HEROES[i % 8], 3)) }
lo.sort((a, b) => prog(a) - prog(b)); hi.sort((a, b) => prog(a) - prog(b)); const t = S => `第 ${S.stage}-${S.wave} 波`;
console.log(`brawl：新手中位到 ${t(lo[6])}（${lo[6].score} 分，最差 ${t(lo[0])}）、熟手中位 ${t(hi[6])}（${hi[6].score} 分）`);
assert(prog(lo[6]) >= 6, '新手中位要打過第 1 關魔王'); assert(prog(lo[0]) >= 3, '最差的新手也要到 1-3'); assert(prog(hi[6]) >= 11, '熟手中位要到第 3 關'); assert(hi.every(S => S.over), '熟手也要會輸'); console.log('brawl ok');
