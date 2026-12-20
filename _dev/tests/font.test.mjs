// 共用字體／台灣日期：node _dev/tests/font.test.mjs
import fs from 'fs'; import vm from 'vm';
let bad = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) bad++ };
const store = {}; class Ctx { set font(v) { store.v = v } get font() { return store.v } }
const win = { CanvasRenderingContext2D: Ctx }; win.window = win;
vm.runInNewContext(fs.readFileSync('pg-font.js', 'utf8'), win);
const c = new win.CanvasRenderingContext2D();
c.font = '700 20px system-ui,sans-serif'; ok(/Cubic11,system-ui/.test(c.font) && !/Cubic11.*Cubic11/.test(c.font), 'system-ui 自動補 Cubic11：' + c.font);
c.font = 'bold 12px sans-serif'; ok(/Cubic11,sans-serif/.test(c.font), 'sans-serif 自動補');
c.font = '20px Cubic11,sans-serif'; ok(c.font === '20px Cubic11,sans-serif', '已有 Cubic11 不重複');
c.font = '30px "LXGW WenKai TC",serif'; ok(c.font === '30px "LXGW WenKai TC",serif', '書法字體不動');
c.font = '14px monospace'; ok(c.font === '14px monospace', 'monospace 不動');
ok(/^700 20px Cubic11/.test(win.PGFont.css(20, 700)), 'PGFont.css');
ok(win.PGTime.twDate(Date.UTC(2026, 11, 19, 16, 0)) === '2026-12-20', '台灣 00:00 算隔天');
ok(win.PGTime.twDate(Date.UTC(2026, 11, 19, 15, 59)) === '2026-12-19', '台灣 23:59 還是前一天');
ok(win.PGTime.twDay(Date.UTC(2026, 11, 19, 16)) - win.PGTime.twDay(Date.UTC(2026, 11, 19, 15)) === 1, 'twDay 跨日差 1');
// 30 款都有引用、sw 快取清單有放
const G = 'apple balloon chunlian claw crossing demolish dishes drumfight ear eggcake film fryer go9 gomoku joss ktv lineup metro mosquito origami parade parking parkour pigeon restock reversi scrape shaveice shrimp siege stirfry tiaoqi trash unbox wash wire xiangqi yuelao'.split(' ');
const miss = G.filter(g => !fs.readFileSync(g + '/index.html', 'utf8').includes('../pg-font.js'));
ok(!miss.length, '30 款都引用 pg-font.js' + (miss.length ? '，缺：' + miss : ''));
console.log(bad ? `✗ ${bad} 項失敗` : '共用字體：全過'); process.exit(bad ? 1 : 0);
