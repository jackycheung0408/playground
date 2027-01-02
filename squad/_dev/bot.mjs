// 機器人玩家：react＝看到出招後幾秒才反應，miss＝漏看機率。回傳跑完的狀態
import fs from 'fs'; import vm from 'vm'; import { fileURLToPath } from 'url';
const ctx = vm.createContext({}); vm.runInContext(fs.readFileSync(fileURLToPath(new URL('../core.js', import.meta.url)), 'utf8'), ctx); export const SQ = ctx.SQ;
export function play({ seed = 1, react = .3, miss = .2, stage = 0, free = true, max = 40 * 60, stop, twist = "normal", team } = {}) {
  let r = seed * 7919; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const s = SQ.newGame({ seed, stage, free, twist, team }); let k = 0, skip = false, was = '', tap = 0, dir = 0; const log = [];
  for (let i = 0; i < max * 60 && s.phase !== 'over'; i++) {
    const p = s.p, o = {}; k++;
    if (s.phase === 'walk' || s.phase === 'boss') {
      const L = [...s.foes, ...(s.phase === 'boss' ? [s.boss] : [])].sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x)), f = L[0], b = s.phase === 'boss' ? s.boss : null;
      const tell = b && b.st !== 'go' && b.st !== 'rest' ? b.mv + b.st : L.some(q => q.st === 'wind' && Math.abs(q.x - p.x) < 60) ? 'w' : ''; if (tell && !was) { skip = R() < miss; tap = s.t + react } was = tell;
      if (!f) o.r = 1; else {
        const dx = f.x - p.x, rg = SQ.HEROES[s.hero].rg - 4 + (f.boss ? 20 : 0);
        if (tell && !skip && s.t > tap) { if (b && (b.mv === 'charge' || b.mv === 'jump' || b.mv === 'shoot')) { if (b.st === 'act' && Math.abs(b.x - p.x) < 110 || s.shots.some(q => !q.own && Math.abs(q.x - p.x) < 60)) o.jump = k % 20 === 0 } else { const away = dx > 0 ? 'l' : 'r'; o[away] = (k % 8) < 5 ? 1 : 0 } }
        else { if (Math.abs(dx) > rg) o[dx > 0 ? 'r' : 'l'] = 1; else { if (Math.sign(dx) !== p.f && !p.act) o[dx > 0 ? 'r' : 'l'] = 1; o.atk = k % 9 === 0; if (s.en > 60 && k % 40 === 0) { o.sp = 1; if (s.hp < 45 && (s.hero === 1 || s.hero === 4)) o.d = 1 } } }
        if (k % 500 === 0) o.sw = 1;
      }
    } else if (s.phase === 'stun') o.sw = k % 12 === 0;
    else if (s.phase === 'robo') { const g = s.gb, rb = s.rb; if (g.st === 'wind') { if (!was) { skip = R() < miss; tap = s.t + react; was = 'g' } if (!skip && s.t > tap) o.gd = 1; else o.atk = k % 10 === 0 } else { was = ''; if (g.x - rb.x > 100) o.r = 1; else o.atk = k % 10 === 0; if (s.en >= 40) o.sp = k % 15 === 0 } }
    else if (s.phase === 'rstun') o.sp = k % 30 === 0;
    const c = s.cleared, l = s.lives; SQ.step(s, o); if (s.cleared > c) log.push({ stage: s.stage + 1, t: Math.round(s.t), lives: s.lives, hp: Math.round(s.hp) }); if (stop && stop(s)) break;
  }
  return { s, log };
}
