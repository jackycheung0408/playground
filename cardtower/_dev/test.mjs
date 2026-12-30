// node cardtower/_dev/test.mjs：規則＋機器人跑整局（兩個角色、很多種子）
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
const T = createRequire(import.meta.url)('../core.js');
const dir = fileURLToPath(new URL('..', import.meta.url));
for (const f of ['app.js', 'sw.js', 'core.js']) execFileSync(process.execPath, ['--check', dir + f]);

// 卡池：每個角色 30 張以上，描述都生得出來
for (const ch of ['chef', 'boba']) {
  const ids = Object.values(T.C).filter(c => c.ch === ch);
  assert.ok(ids.length >= 30, ch + ' 卡數 ' + ids.length);
  for (const c of ids) for (const u of [0, 1]) { const d = T.desc(c.id, u); assert.ok(d && !d.includes('undefined') && !d.includes('NaN'), c.id + ' ' + d) }
  for (const rar of ['c', 'u', 'r']) assert.ok(T.pool(ch, rar).length >= 5, ch + rar);
}
// 傷害公式：火力、軟爛、破皮
{ const r = T.newRun('chef', 't1'); const cb = T.startFight(r, 'F', ['bag']); const e = cb.es[0];
  cb.pl.st.str = 2; assert.equal(T.calcP2E(cb, e, 6), 8); e.st.vuln = 1; assert.equal(T.calcP2E(cb, e, 6), 12); cb.pl.st.weak = 1; assert.equal(T.calcP2E(cb, e, 6), 9) }
// 地圖：每個點都走得到、走得出去
for (let s = 0; s < 200; s++) { const r = T.newRun('boba', 'm' + s); const m = r.map;
  for (let i = 0; i < m.length - 1; i++) { m[i].forEach(n => assert.ok(n.to.length > 0)); m[i + 1].forEach((_, k) => assert.ok(m[i].some(n => n.to.includes(k)), 'orphan')) }
  assert.ok(m[5].every(n => n.t === 'T') && m[10].every(n => n.t === 'R') && m[0].every(n => n.t === 'F')) }
// 確定性：同種子同選擇同結果
assert.equal(JSON.stringify(T.newRun('chef', 'same').map), JSON.stringify(T.newRun('chef', 'same').map));

// 機器人：貪心打牌
function botTurn(cb) {
  for (let g = 0; g < 40 && !cb.won && !cb.lost; g++) {
    let best = -1, bs = -1e9;
    cb.hand.forEach((k, i) => { if (!T.canPlay(cb, i)) return; const c = T.C[k.id]; let s = T.cost(k.id, k.up) === 0 ? 5 : 0;
      s += c.t === 'pow' ? 30 : c.t === 'atk' ? 10 : 8; const inc = cb.es.reduce((a, e) => { const t = T.intent(cb, e); return a + (e.hp > 0 && t ? t.d * t.x : 0) }, 0);
      if (T.desc(k.id, k.up).includes('格擋') && cb.pl.blk < inc) s += 12; if (s > bs) { bs = s; best = i } });
    if (best < 0) break;
    const tgt = cb.es.reduce((b, e, i) => e.hp > 0 && (b < 0 || e.hp < cb.es[b].hp) ? i : b, -1);
    T.play(cb, best, tgt);
  }
  T.endTurn(cb);
}
function botRun(ch, seed) {
  const r = T.newRun(ch, seed); let guard = 0;
  while (!r.over && guard++ < 5000) {
    // 存讀檔：JSON 來回不會壞
    if (guard % 7 === 0 && r.scene !== 'combat') { const c = JSON.parse(JSON.stringify(r)); assert.equal(JSON.stringify(c), JSON.stringify(r)) }
    if (r.scene === 'map') { const ch = T.choices(r); const pref = ch.find(j => j !== 'B' && r.map[r.row + 1][j].t === (r.hp < r.maxHp * .5 ? 'R' : 'E')) ?? ch[0]; assert.ok(T.enter(r, pref)) }
    else if (r.scene === 'combat') { let t = 0; while (!r.cb.won && !r.cb.lost && t++ < 80) botTurn(r.cb); if (!r.cb.won && !r.cb.lost) throw new Error('戰鬥卡住 ' + seed); if (T.lostCheck(r)) break }
    else if (r.scene === 'reward') { T.takeGold(r); T.takeRelic(r); if (r.room.cards.length) T.takeCard(r, 0); T.leaveRoom(r) }
    else if (r.scene === 'bossrelic') T.pickBossRelic(r, 0);
    else if (r.scene === 'rest') { if (r.hp < r.maxHp * .6) T.rest(r); else { const k = r.deck.find(k => !k.up && T.C[k.id].t !== 'junk'); if (k) T.restUpgrade(r, k.u) } T.leaveRoom(r) }
    else if (r.scene === 'shop') { T.buyCard(r, 4); T.buyRelic(r, 0); const j = r.deck.find(k => k.id.endsWith('strike')); if (j) T.buyRemove(r, j.u); T.leaveRoom(r) }
    else if (r.scene === 'event') { const res = T.eventChoose(r, 0) || T.eventChoose(r, 1); if (r.scene === 'event') { if (r.room.pick) assert.ok(T.eventPick(r, r.deck.find(k => !k.up).u)); T.leaveRoom(r) } }
    else throw new Error('scene ' + r.scene);
    assert.ok(r.hp <= r.maxHp && r.gold >= 0, 'hp/gold');
  }
  assert.ok(r.over, '沒結束 ' + seed);
  return r;
}
const stat = {};
for (const ch of ['chef', 'boba']) { let w = 0, fl = 0, sc = 0; const N = 60;
  for (let s = 0; s < N; s++) { const r = botRun(ch, ch + s); w += r.won; fl += T.floorNo(r) > 0 ? (r.act - 1) * 12 + Math.min(12, r.row + 1) : 0; sc = Math.max(sc, T.score(r)); assert.ok(T.score(r) >= 0 && T.score(r) <= 3000) }
  stat[ch] = { win: w / N, avgFloor: (fl / N).toFixed(1), best: sc }; }
console.log('機器人', JSON.stringify(stat));
for (const ch in stat) assert.ok(+stat[ch].avgFloor >= 8, ch + ' 機器人太容易死');
// 畫面：結束回合要先解除忙碌再重畫（曾經按完一直是灰的）；共用圖示不動 SVG 文字（曾經把地圖圖示清空）
{ const src = f => readFileSync(new URL(f, import.meta.url), 'utf8'), h = src('../app.js').split("$('#endBtn').onclick")[1].split('};')[0];
  assert.ok(h.indexOf('busy = false') > 0 && h.indexOf('busy = false') < h.indexOf('fight()'), '結束回合鈕會卡灰');
  assert.ok(src('../../pg-pixel-icons.js').includes('ownerSVGElement'), 'SVG 文字的 emoji 會被清空') }
console.log('cardtower ok');
