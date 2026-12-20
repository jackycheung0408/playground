// 刮刮樂老闆：畫面、刮票、聲音、存檔、排行榜（規則在 core.js）
"use strict";
const $ = s => document.querySelector(s);
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const fmt = n => "$" + Math.round(n).toLocaleString();
const amt = v => v >= 10000 ? (v / 10000) + "萬" : v.toLocaleString();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const today = () => dayKeyAt(Date.now());
const set = Object.assign({ vib: true }, ls.get('sc.set', {}));
// 聲音走全站 PGJuice（pg.mute）；舊的 sc.set.snd=false 讀進來轉成 pg.mute
if (set.snd === false) { try { if (localStorage.getItem('pg.mute') == null) PGJuice.setMuted(true) } catch (e) { } }
if ('snd' in set) { delete set.snd; ls.set('sc.set', set) }
let S = null, token = 0;

/* ---------- 聲音、震動 ---------- */
let AC = null, NB = null;
function ac() {
  if (!AC) { try { AC = (window.PGJuice&&PGJuice.ctx&&PGJuice.ctx()||new (window.AudioContext||window.webkitAudioContext)()); const n = AC.sampleRate; NB = AC.createBuffer(1, n, n); const d = NB.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1 } catch (e) { AC = null } }
  if (AC && AC.state === "suspended") AC.resume(); return AC;
}
function scrape(speed) {
  if (PGJuice.muted) return; const a = ac(); if (!a) return; const t = a.currentTime;
  const s = a.createBufferSource(); s.buffer = NB; const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2000 + Math.min(speed, 3) * 1500 + Math.random() * 700; f.Q.value = 1.1;
  const g = a.createGain(), v = Math.min(.35, .06 + speed * .1); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .075);
  s.connect(f).connect(g).connect(a.destination); s.start(t, Math.random() * .9, .09);
}
function tone(fr, d, type = "triangle", v = .14, when = 0) { PGJuice.tone(fr, d, type, v, when) }
const sfx = {
  sale() { tone(1320, .08, "square", .06); tone(1760, .18, "square", .06, .07) },
  win(big) { const n = big ? [523, 659, 784, 1047, 1319, 1568] : [659, 784, 1047]; n.forEach((f, i) => tone(f, .25, "triangle", .16, i * .08)); if (big) for (let i = 0; i < 8; i++) tone(2000 + i * 150, .1, "square", .04, .5 + i * .06) },
  lose() { tone(392, .22, "sine", .12); tone(330, .35, "sine", .12, .18) },
  tap() { tone(880, .05, "sine", .08) },
  bye() { tone(300, .2, "sine", .08) },
};
const buzz = p => { if (set.vib) PGJuice.buzz(p) };

/* ---------- 碎屑、彩帶 ---------- */
const fx = $("#fx"), fxc = fx.getContext("2d"); let parts = [], fxOn = false, fxLast = 0;
function fxSize() { const d = devicePixelRatio || 1; fx.width = innerWidth * d; fx.height = innerHeight * d; fxc.setTransform(d, 0, 0, d, 0, 0) }
addEventListener("resize", fxSize); fxSize();
const SILVER = ["#c9ced6", "#aeb4bd", "#e3e6ea", "#9aa1ab", "#d7dbe0"], CONF = ["#ffc93c", "#ff5a7a", "#5fe0b5", "#7db4ff", "#fff"];
function spawn(x, y, dx, dy, n, conf) {
  for (let i = 0; i < n && parts.length < 500; i++) parts.push({
    x, y, vx: conf ? (Math.random() - .5) * 700 : -dx * (20 + Math.random() * 60) + (Math.random() - .5) * 160, vy: conf ? -300 - Math.random() * 500 : -Math.random() * 160 - dy * 20,
    s: conf ? 5 + Math.random() * 5 : 1.5 + Math.random() * 3.5, r: Math.random() * 6, vr: (Math.random() - .5) * 14, c: (conf ? CONF : SILVER)[Math.floor(Math.random() * 5)], life: conf ? 2.2 : 1.6, w: .5 + Math.random()
  });
  if (!fxOn) { fxOn = true; fxLast = performance.now(); requestAnimationFrame(fxLoop) }
}
function fxLoop(now) {
  const dt = Math.min(.05, (now - fxLast) / 1000); fxLast = now; fxc.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => (p.life -= dt) > 0 && p.y < innerHeight + 20);
  for (const p of parts) {
    p.vy += 1300 * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
    fxc.save(); fxc.translate(p.x, p.y); fxc.rotate(p.r); fxc.globalAlpha = Math.min(1, p.life * 2); fxc.fillStyle = p.c; fxc.fillRect(-p.s / 2, -p.s * p.w / 2, p.s, p.s * p.w); fxc.restore();
  }
  if (parts.length) requestAnimationFrame(fxLoop); else { fxOn = false; fxc.clearRect(0, 0, innerWidth, innerHeight) }
}

/* ---------- 畫彩券 ---------- */
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath() }
function fit(c, s, w, px, wt = 900) { c.font = `${wt} ${px}px system-ui`; const m = c.measureText(s).width; if (m > w) c.font = `${wt} ${px * w / m}px system-ui` }
function geomOf(t, W, H) {
  const p = W * .06, play = { x: p, y: H * .3, w: W - 2 * p, h: H * .6 }, g = W * .022, rects = [];
  const grid = (x, y, w, h, cols, rows) => { const cw = (w - g * (cols + 1)) / cols, ch = (h - g * (rows + 1)) / rows; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) rects.push({ x: x + g + c * (cw + g), y: y + g + r * (ch + g), w: cw, h: ch }) };
  let win = [];
  if (t.kind === "num") {
    const k = t.cells >= 8 ? 3 : 2, bw = play.w * .2, y = play.y + play.h * .09, h = play.h * .19;
    for (let i = 0; i < k; i++) win.push({ x: play.x + play.w / 2 + (i - (k - 1) / 2) * (bw + g) - bw / 2, y, w: bw, h });
    grid(play.x, play.y + play.h * .36, play.w, play.h * .64, t.cells / 2, 2);
  } else grid(play.x, play.y, play.w, play.h, 3, t.cells / 3);
  return { W, H, p, play, cells: rects, win, all: win.concat(rects) };
}
function drawTicket(c, t, x, G, hl) {
  const { W, H, p, play } = G; c.clearRect(0, 0, W, H);
  rr(c, 0, 0, W, H, 18); const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, t.c1); gr.addColorStop(1, t.c2); c.fillStyle = gr; c.fill();
  c.save(); c.setLineDash([6, 6]); c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 2; rr(c, 7, 7, W - 14, H - 14, 13); c.stroke(); c.restore();
  c.textBaseline = "middle"; c.textAlign = "left"; c.font = `${W * .13}px system-ui`; c.fillText(t.icon, p, H * .085);
  c.fillStyle = t.ink; c.font = `900 ${W * .085}px "Noto Sans TC",system-ui`; c.fillText(t.name, p + W * .17, H * .065);
  c.font = `700 ${W * .045}px "Noto Sans TC",system-ui`; c.fillText("最高獎 $" + amt(t.top), p + W * .17, H * .125);
  const bx = W - p - W * .085, by = H * .085; c.beginPath(); c.arc(bx, by, W * .085, 0, 7); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 3; c.strokeStyle = t.ink; c.stroke();
  c.fillStyle = t.ink; c.textAlign = "center"; c.font = `900 ${W * (t.face >= 1000 ? .045 : .055)}px system-ui`; c.fillText("$" + t.face, bx, by + 1);
  c.font = `700 ${W * .042}px "Noto Sans TC",system-ui`; c.fillText(t.kind === "tri" ? "刮出 3 個相同金額，就得該金額" : "你的號碼對中任一中獎號碼，得該格金額", W / 2, H * .215);
  rr(c, play.x, play.y, play.w, play.h, 12); c.fillStyle = "#fff8ec"; c.fill();
  const L = x.lay, J = judge(t, L);
  const cell = (r, on) => { rr(c, r.x, r.y, r.w, r.h, 8); c.fillStyle = on ? "#ffe36a" : "#fff"; c.fill(); c.lineWidth = on ? 4 : 2; c.strokeStyle = on ? "#e0202f" : t.c2; c.stroke() };
  c.fillStyle = t.ink; c.textAlign = "center";
  if (t.kind === "num") {
    c.font = `700 ${W * .036}px "Noto Sans TC",system-ui`; c.fillStyle = t.ink; c.fillText("中獎號碼", W / 2, play.y + play.h * .05);
    G.win.forEach((r, i) => { cell(r, hl && L.cells.some((c, j) => J.hl[j] && c.n === L.win[i])); c.fillStyle = "#c2185b"; c.font = `900 ${r.h * .6}px system-ui`; c.fillText(L.win[i], r.x + r.w / 2, r.y + r.h / 2 + 1) });
    c.fillStyle = t.ink; c.font = `700 ${W * .036}px "Noto Sans TC",system-ui`; c.fillText("你的號碼", W / 2, play.y + play.h * .33);
    G.cells.forEach((r, i) => { const on = hl && J.hl[i]; cell(r, on); c.fillStyle = t.ink; c.font = `900 ${r.h * .38}px system-ui`; c.fillText(L.cells[i].n, r.x + r.w / 2, r.y + r.h * .38); fit(c, "$" + amt(L.cells[i].v), r.w * .86, r.h * .2, 700); c.fillStyle = "#555"; c.fillText("$" + amt(L.cells[i].v), r.x + r.w / 2, r.y + r.h * .76) });
  } else {
    G.cells.forEach((r, i) => { const on = hl && J.hl[i]; cell(r, on); c.font = `${r.h * .26}px system-ui`; c.fillText(t.icon, r.x + r.w / 2, r.y + r.h * .3); c.fillStyle = on ? "#c2185b" : t.ink; const s = "$" + amt(L.cells[i].v); fit(c, s, r.w * .86, r.h * .3); c.fillText(s, r.x + r.w / 2, r.y + r.h * .68); c.fillStyle = t.ink });
  }
  c.fillStyle = t.ink; c.globalAlpha = .75; c.font = `${W * .032}px "Noto Sans TC",system-ui`; c.fillText(`No.${x.no}　遊戲幣模擬．非真實彩券`, W / 2, H * .95); c.globalAlpha = 1;
}
function drawCoat(c, G) {
  const { W, H, play } = G, x = play.x - 2, y = play.y - 2, w = play.w + 4, h = play.h + 4;
  c.clearRect(0, 0, W, H); c.save(); rr(c, x, y, w, h, 12); c.clip();
  const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, "#d9dde2"); g.addColorStop(.45, "#b4bac2"); g.addColorStop(.55, "#e9ecef"); g.addColorStop(1, "#a7adb6"); c.fillStyle = g; c.fillRect(x, y, w, h);
  for (let i = 0; i < w * h / 40; i++) { c.fillStyle = Math.random() < .5 ? "rgba(255,255,255,.35)" : "rgba(90,95,105,.18)"; c.fillRect(x + Math.random() * w, y + Math.random() * h, 1.5, 1.5) }
  c.strokeStyle = "rgba(255,255,255,.18)"; c.lineWidth = 6; for (let i = -h; i < w; i += 22) { c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + h, y); c.stroke() }
  c.fillStyle = "rgba(95,100,112,.32)"; c.font = `900 ${W * .055}px "Noto Sans TC",system-ui`; c.textAlign = "center"; c.textBaseline = "middle";
  for (let r = 0; r < 6; r++) for (let k = 0; k < 4; k++) { c.save(); c.translate(x + w * (k + .5 + (r % 2) * .5) / 4, y + h * (r + .5) / 6); c.rotate(-.25); c.fillText("刮刮看", 0, 0); c.restore() }
  c.restore();
}

/* ---------- 刮票 ---------- */
const tk = $("#tk"), under = $("#under"), coat = $("#coat"), uc = under.getContext("2d"), cc = coat.getContext("2d"), stamp = $("#stamp");
let SC = null; // 正在刮的這張
function setupTicket(x, onDone) {
  const t = TT[x.t], top = $("#scrTop").offsetHeight + 60, maxH = innerHeight - top - 40, W = Math.floor(Math.min(innerWidth - 20, 400, maxH / 1.45)), H = Math.floor(W * 1.45), d = devicePixelRatio || 1;
  tk.style.width = W + "px"; tk.style.height = H + "px";
  for (const cv of [under, coat]) { cv.width = W * d; cv.height = H * d; cv.style.width = W + "px"; cv.style.height = H + "px"; cv.getContext("2d").setTransform(d, 0, 0, d, 0, 0) }
  const G = geomOf(t, W, H); drawTicket(uc, t, x, G, false); drawCoat(cc, G);
  coat.style.transition = "none"; coat.style.opacity = 1; void coat.offsetWidth; coat.style.transition = "";
  stamp.className = ""; stamp.textContent = "";
  const gs = Math.max(4, W / 70), nx = Math.ceil(G.play.w / gs), ny = Math.ceil(G.play.h / gs), owner = new Int16Array(nx * ny).fill(-1), seen = new Uint8Array(nx * ny);
  const need = G.all.map(() => 0), got = G.all.map(() => 0);
  G.all.forEach((r, ri) => { const mx = r.w * .14, my = r.h * .14; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const cx = G.play.x + (i + .5) * gs, cy = G.play.y + (j + .5) * gs; if (cx > r.x + mx && cx < r.x + r.w - mx && cy > r.y + my && cy < r.y + r.h - my) { owner[j * nx + i] = ri; need[ri]++ } } });
  SC = { x, t, G, gs, nx, ny, owner, seen, need, got, r: W * (.055 + .018 * S.up.nail), onDone, done: false, t0: performance.now(), last: null, lastSnd: 0, lastVib: 0, acc: 0 };
}
function eraseAt(px, py) {
  const s = SC, r = s.r; cc.globalCompositeOperation = "destination-out"; cc.beginPath(); cc.arc(px, py, r * (.88 + Math.random() * .24), 0, 7); cc.fill();
  for (let k = 0; k < 2; k++) { const a = Math.random() * 7; cc.beginPath(); cc.arc(px + Math.cos(a) * r * .95, py + Math.sin(a) * r * .95, r * (.15 + Math.random() * .2), 0, 7); cc.fill() }
  cc.globalCompositeOperation = "source-over";
  const { G, gs, nx, ny } = s, i0 = Math.max(0, Math.floor((px - r - G.play.x) / gs)), i1 = Math.min(nx - 1, Math.floor((px + r - G.play.x) / gs)), j0 = Math.max(0, Math.floor((py - r - G.play.y) / gs)), j1 = Math.min(ny - 1, Math.floor((py + r - G.play.y) / gs));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i; if (s.seen[k]) continue; const cx = G.play.x + (i + .5) * gs - px, cy = G.play.y + (j + .5) * gs - py; if (cx * cx + cy * cy <= r * r * .8) { s.seen[k] = 1; if (s.owner[k] >= 0) s.got[s.owner[k]]++ } }
}
function checkDone() {
  const s = SC; if (!s || s.done) return; if (!s.need.every((n, i) => s.got[i] >= n * .55)) return;
  s.done = true; s.secs = (performance.now() - s.t0) / 1000; coat.style.opacity = 0; drawTicket(uc, s.t, s.x, s.G, true);
  const p = s.x.prize, big = p >= s.t.face * 10, rc = tk.getBoundingClientRect();
  setTimeout(() => {
    stamp.textContent = p ? "中 $" + amt(p) + "！" : "槓龜～"; stamp.className = "on" + (p ? "" : " lose");
    PGJuice.pop(stamp); if (p) { sfx.win(big); buzz(big ? [40, 60, 40, 60, 120] : [30, 50, 30]); spawn(rc.left + rc.width / 2, rc.top + rc.height * .45, 0, 0, big ? 160 : 60, true) } else { sfx.lose(); buzz(20); PGJuice.shake(tk) }
    s.onDone(s);
  }, 350);
}
function onDown(e) {
  if (!SC || SC.done) return; e.preventDefault(); ac(); coat.setPointerCapture(e.pointerId);
  const b = coat.getBoundingClientRect(); SC.last = { x: e.clientX - b.left, y: e.clientY - b.top, t: performance.now() }; eraseAt(SC.last.x, SC.last.y); checkDone();
}
function onMove(e) {
  const s = SC; if (!s || s.done || !s.last) return; e.preventDefault();
  const b = coat.getBoundingClientRect(), evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of (evs.length ? evs : [e])) {
    const x = ev.clientX - b.left, y = ev.clientY - b.top, dx = x - s.last.x, dy = y - s.last.y, dist = Math.hypot(dx, dy); if (dist < 1) continue;
    const st = Math.max(1, s.r * .35), n = Math.ceil(dist / st);
    for (let k = 1; k <= n; k++) eraseAt(s.last.x + dx * k / n, s.last.y + dy * k / n);
    const now = performance.now(), sp = dist / Math.max(4, now - s.last.t);
    s.acc += dist; if (s.acc > 5) { s.acc = 0; spawn(ev.clientX, ev.clientY, dx / dist, dy / dist, 1 + (Math.random() < .6 ? 1 : 0) + (sp > 1 ? 1 : 0), false) }
    if (now - s.lastSnd > 38) { s.lastSnd = now; scrape(sp) }
    if (now - s.lastVib > 80) { s.lastVib = now; buzz(6) }
    s.last = { x, y, t: now };
  }
  checkDone();
}
function onUp() { if (SC) SC.last = null }
coat.addEventListener("pointerdown", onDown); coat.addEventListener("pointermove", onMove); coat.addEventListener("pointerup", onUp); coat.addEventListener("pointercancel", onUp);

// 幫客人刮完所有票，回傳平均每張幾秒
function scratchSession(cur) {
  return new Promise(res => {
    const ty = CT[cur.c.ty], n = cur.tix.length, limit = fastSec(S) * n, bar = $("#tbar"), fill = bar.firstElementChild;
    $("#scr").hidden = false; $("#scrWho").textContent = ty.face; let k = 0, used = 0, live = true;
    const say = (s, w) => { const el = $("#scrSay"); el.textContent = s; el.classList.toggle("win", !!w) };
    const tick = () => { if (!live) return; const cur = used + (SC && !SC.done ? (performance.now() - SC.t0) / 1000 : 0), f = Math.max(0, 1 - cur / limit); fill.style.transform = `scaleX(${f})`; bar.classList.toggle("slow", f <= 0); requestAnimationFrame(tick) };
    const next = () => {
      if (k >= n) { live = false; SC = null; $("#scr").hidden = true; res(used / n); return }
      $("#scrN").textContent = `第 ${k + 1}/${n} 張`; say(k ? "再一張！" : "老闆幫我刮！");
      setupTicket(cur.tix[k], s => {
        used += s.secs; const p = s.x.prize;
        say(p ? (p >= s.t.face * 10 ? "哇啊啊！中大獎了！！" : `中了 $${amt(p)}！`) : ["唉…沒中", "再接再厲", "下次一定中"][k % 3], p);
        k++; setTimeout(next, p ? 1500 : 950);
      });
    };
    requestAnimationFrame(tick); next();
  });
}

/* ---------- 店面畫面 ---------- */
let tab = "stock";
let lastCash = null;
function hud() {
  if (lastCash != null && S.cash > lastCash && !$("#game").hidden) { PGJuice.pop($("#hCash")); PGJuice.float($("#hCash"), "+" + fmt(S.cash - lastCash), "#5fe0b5") } lastCash = S.cash;
  $("#hCash").textContent = fmt(S.cash); $("#hPop").textContent = S.pop;
  $("#hDay").textContent = S.mode !== "free" ? `第 ${Math.min(S.day, DAYS)}/${DAYS} 天` : `第 ${S.day} 天`; $("#hMode").textContent = S.mode === "daily" ? "今日挑戰" : S.mode === "run" ? "自由挑戰" : "經營";
  $("#lvTag").textContent = lvlOf(S) + " 級店"; $("#sign").className = "sign" + (S.up.light ? " neon" + S.up.light : "");
  $("#extras").textContent = (S.up.cat ? "🐱" : "") + (S.up.board ? "📜" : ""); $("#ac").textContent = S.up.ac ? "❄️" : "";
  const sh = $("#shelf"); sh.innerHTML = "";
  const on = TICKETS.filter(t => S.stock[t.id] > 0);
  for (let i = 0; i < slotsOf(S); i++) {
    const t = on[i], d = document.createElement("div");
    if (t) { d.className = "mini"; d.style.background = `linear-gradient(${t.c1},${t.c2})`; d.innerHTML = `<span></span><b></b><em></em>${S.hot === t.id ? '<span class="hot">🔥</span>' : ""}`; d.firstChild.textContent = t.icon; d.querySelector("b").textContent = "$" + t.face; d.querySelector("em").textContent = "×" + S.stock[t.id] }
    else { d.className = "mini empty"; d.textContent = "空" }
    sh.append(d);
  }
}
const saveKey = m => m === "daily" ? 'sc.daily' : m === "run" ? 'sc.run' : 'sc.save';
function save() { if (!S) return; ls.set(saveKey(S.mode), S) }
function item(icon, bg, title, sub, acts) {
  const d = document.createElement("div"); d.className = "item"; d.innerHTML = '<div class="ic"></div><div><h4></h4><p></p></div><div class="acts"></div>';
  d.querySelector(".ic").textContent = icon; d.querySelector(".ic").style.background = bg; d.querySelector("h4").textContent = title; d.querySelector("p").textContent = sub;
  for (const [txt, fn, dis, ghost] of acts) { const b = document.createElement("button"); b.textContent = txt; b.disabled = !!dis; if (ghost) b.className = "ghost"; b.onclick = () => { fn(); sfx.tap(); save(); hud(); renderPrep() }; d.querySelector(".acts").append(b) }
  return d;
}
function renderPrep() {
  $("#tabStock").classList.toggle("on", tab === "stock"); $("#tabUp").classList.toggle("on", tab === "up");
  const L = $("#list"); L.innerHTML = "";
  if (tab === "stock") {
    const info = document.createElement("p"); info.style.cssText = "margin:0;font-size:13px;color:var(--mut);text-align:center"; info.textContent = `貨架 ${usedSlots(S)}/${slotsOf(S)} 格 · 每包 ${PACK} 張、進價 8 折 · 今天預計 ${custCount(S)} 位客人`; L.append(info);
    for (const t of TICKETS) {
      const lock = t.lvl > lvlOf(S), why = canBuyPack(S, t.id), n = S.stock[t.id] || 0;
      const sub = lock ? `要 ${t.lvl} 級店才進得到` : `最高獎 $${amt(t.top)} · 庫存 ${n} 張` + (S.hot === t.id ? " · 🔥熱門" : "");
      const acts = lock ? [] : [[why === "slots" ? "貨架滿了" : why === "cash" ? "錢不夠" : `進一包 ${fmt(packCost(t))}`, () => buyPack(S, t.id), why]];
      if (n) acts.push(["退貨", () => returnStock(S, t.id), false, true]);
      const d = item(t.icon, `linear-gradient(${t.c1},${t.c2})`, `${t.name}　$${t.face}`, sub, acts); if (lock) d.classList.add("lock"); L.append(d);
    }
  } else {
    for (const u of UPS) {
      const k = S.up[u.id], c = upCost(S, u.id), max = u.costs.length;
      L.append(item(u.icon, "rgba(255,255,255,.1)", `${u.name}　${k}/${max}`, u.desc, [[c == null ? "已滿級" : fmt(c), () => buyUp(S, u.id), c == null || S.cash < c]]));
    }
  }
}
function phaseUI() {
  const prep = S.phase === "prep";
  $("#prep").hidden = !prep; $("#list").hidden = !prep; $("#bOpen").hidden = !prep; $("#log").hidden = prep; $("#prog").hidden = prep;
  if (prep) { $("#cust").className = "away"; $("#queue").textContent = ""; renderPrep(); $("#bOpen").textContent = `開門營業 ▶（第 ${S.day} 天）` }
  hud();
}
function log(s, w) { const L = $("#log"), d = document.createElement("div"); d.textContent = s; if (w) d.className = "w"; L.prepend(d); while (L.children.length > 6) L.lastChild.remove() }
function bub(s, w) { const b = $("#bub"); b.textContent = s; b.className = w ? "win" : "" }
async function runDay() {
  const my = ++token; phaseUI();
  while (S.phase === "open" && S.open.ci < S.open.n) {
    const cur = current(S), ty = CT[cur.c.ty], left = S.open.n - S.open.ci - 1;
    $("#prog").textContent = `第 ${S.open.ci + 1}/${S.open.n} 位客人`; $("#queue").textContent = "🚶".repeat(Math.min(5, left));
    const cu = $("#cust"); bub(""); $("#who").textContent = ty.face; cu.className = "away"; void cu.offsetWidth; cu.className = ""; await sleep(520); if (my !== token) return;
    let out;
    if (cur.o.leave) {
      bub(cur.o.leave === "empty" ? "架上什麼都沒有？" : "太貴了啦…"); await sleep(1100); if (my !== token) return;
      out = settle(S, null); sfx.bye(); log(`${ty.face} ${ty.name}買不到想要的，走了（人氣 -2）`);
    } else {
      const t = TT[cur.o.t]; bub(`${cur.o.qty} 張「${t.name}」`); sfx.sale(); await sleep(800); if (my !== token) return;
      if (!cur.c.help) {
        bub("我自己帶回去刮～"); await sleep(700); if (my !== token) return;
        out = settle(S, null); const p = cur.tix.reduce((a, x) => a + x.prize, 0);
        if (p) { bub(`中了 $${amt(p)}！紅包給你`, 1); sfx.win(p >= t.face * 10); log(`${ty.face} ${ty.name}自己刮中 $${amt(p)}，回來包紅包 ${fmt(out.bonus)}`, 1) }
        else { bub("沒中…下次再來"); log(`${ty.face} ${ty.name}買 ${cur.o.qty} 張自己刮，沒中`) }
        await sleep(900);
      } else {
        bub("老闆幫我刮！"); await sleep(500); if (my !== token) return;
        const secs = await scratchSession(cur); if (my !== token) return;
        out = settle(S, secs); const p = cur.tix.reduce((a, x) => a + x.prize, 0);
        bub(out.fast ? `手好快！小費 ${fmt(out.tip)}` : `謝謝老闆～小費 ${fmt(out.tip)}`, p);
        log(`${ty.face} 幫${ty.name}刮 ${cur.o.qty} 張` + (p ? `，中 $${amt(p)}！紅包 ${fmt(out.bonus)}` : "，沒中") + ` · 小費 ${fmt(out.tip)}` + (out.fast ? "⚡" : ""), p);
        await sleep(900);
      }
    }
    save(); hud(); if (my !== token) return; $("#cust").className = "gone"; await sleep(350); if (my !== token) return;
  }
  const sum = endDay(S); save(); hud(); showSum(sum);
}
function showSum(sum) {
  const m = $("#mSum"), c = $("#sumCard"); m.hidden = false;
  const grid = `<div class="sum"><div><b>${sum.sold}</b><span>賣出張數</span></div><div><b>${fmt(sum.sales)}</b><span>營業額</span></div><div><b>${fmt(sum.tips)}</b><span>小費</span></div><div><b>${fmt(sum.bonus)}</b><span>中獎紅包（${sum.wins} 張中）</span></div><div><b>${sum.helped}/${sum.n}</b><span>幫刮客人${sum.lost ? `（${sum.lost} 位沒買到）` : ""}</span></div><div><b>${sum.gain >= 0 ? "+" : ""}${fmt(sum.gain)}</b><span>今天資產變化</span></div></div>`;
  if (S.done) {
    const score = assets(S), daily = S.mode === "daily", ok = !daily || S.dayKey === today(), extra = { sold: S.stats.sold, wins: S.stats.wins, best: S.stats.best };
    if (daily) { const best = ls.get('sc.dbest', null); if (ok && (!best || best.key !== S.dayKey || score > best.score)) ls.set('sc.dbest', { key: S.dayKey, score }) }
    else if (score > ls.get('sc.rbest', 0)) ls.set('sc.rbest', score);
    c.innerHTML = `<h2>${daily ? "今日挑戰" : "自由挑戰"}完成！</h2><p style="text-align:center">7 天後總資產</p><div class="big">${fmt(score)}</div>${grid}<div id="sRank"></div>${ok ? "" : '<p style="text-align:center;font-size:13px;color:#7a6280">已經過了午夜，這局不計入排行榜。</p>'}<button class="btn main" id="sNext">${daily ? "再挑戰一次" : "再來一局"}</button><button class="btn" id="sMenu">回選單</button>`;
    RES = { score, daily }; PGJuice.pop(c.querySelector('.big')); PGJuice.sfx(score >= 6000 ? 'win' : 'good');
    // 全站榜（../pg-board.js）：自由挑戰上主榜 scratch，今日挑戰上小榜 scratch_d
    if (!daily) PGBoard.submit('scratch', score, $("#sRank"), extra); else if (ok) PGBoard.submitDaily('scratch', score, $("#sRank"), extra);
    $("#sNext").onclick = () => { m.hidden = true; (daily ? $("#tDaily") : $("#tRun")).onclick() };
    $("#sMenu").onclick = () => { m.hidden = true; toTitle() };
    return;
  }
  c.innerHTML = `<h2>第 ${sum.day} 天收店</h2>${grid}<p style="text-align:center;font-size:13px;color:#7a6280">總資產 ${fmt(sum.assets)} · 人氣 ${S.pop}${S.hot ? ` · 「${TT[S.hot].name}」變熱門了` : ""}</p><button class="btn main" id="sNext">準備第 ${S.day} 天 ▶</button>`;
  $("#sNext").onclick = () => { m.hidden = true; tab = "stock"; phaseUI() };
}

/* ---------- 選單 ---------- */
function toTitle() {
  token++; SC = null; $("#scr").hidden = true; $("#game").hidden = true; $("#title").hidden = false;
  const f = ls.get('sc.save', null), d = ls.get('sc.daily', null), best = ls.get('sc.dbest', null), r = ls.get('sc.run', null), rb = ls.get('sc.rbest', 0);
  $("#tFree").innerHTML = f ? `🏪 繼續經營<small>第 ${f.day} 天 · 資產 ${fmt(assets(f))}（不上榜）</small>` : "🏪 開一間店<small>無限經營、自動存檔（不上榜）</small>"; $("#tReset").hidden = !f;
  $("#tRun").innerHTML = "▶ 自由挑戰" + (r && !r.done ? `（第 ${r.day}/${DAYS} 天）` : "") + `<small>${rb ? "你的最佳 " + fmt(rb) + " · " : ""}隨機一批客人，7 天賺最多上主榜</small>`;
  const dOk = d && d.dayKey === today(), bOk = best && best.key === today();
  $("#tDaily").innerHTML = "⭐ 今日挑戰" + (dOk && !d.done ? `（第 ${d.day}/${DAYS} 天）` : "") + `<small>${bOk ? "今天最佳 " + fmt(best.score) + " · 可以再挑戰" : "7 天賺最多，全台同一批客人"}</small>`;
  $("#tSnd").textContent = PGJuice.muted ? "🔇 聲音關" : "🔊 聲音開"; $("#tVib").textContent = set.vib ? "📳 震動開" : "📴 震動關";
}
function start(st) {
  S = st; lastCash = null; $("#title").hidden = true; $("#game").hidden = false; $("#log").innerHTML = ""; tab = "stock";
  if (S.phase === "open") runDay(); else phaseUI();
  if (!ls.get('sc.seen', false)) { ls.set('sc.seen', true); $("#mHelp").hidden = false }
}
$("#tRun").onclick = () => { ac(); const r = ls.get('sc.run', null); start(r && !r.done ? r : newShop("run", "run-" + Math.floor(Math.random() * 1e9))) };
$("#tFree").onclick = () => { ac(); start(ls.get('sc.save', null) || newShop("free", Math.floor(Math.random() * 1e9))) };
$("#tReset").onclick = () => { if (confirm("把店收掉、從 $3,000 重新開一間？目前的店會消失。")) { localStorage.removeItem('sc.save'); toTitle() } };
$("#tDaily").onclick = () => { ac(); const d = ls.get('sc.daily', null), k = today(); start(d && d.dayKey === k && !d.done ? d : newShop("daily", dailySeed(k), k)) };
$("#tBoard").onclick = () => PGBoard.open('scratch');
$("#tHelp").onclick = () => { $("#mHelp").hidden = false };
$("#hClose").onclick = () => { $("#mHelp").hidden = true };
$("#tSnd").onclick = () => { PGJuice.setMuted(!PGJuice.muted); if (!PGJuice.muted) PGJuice.sfx('tap'); toTitle() };
$("#tVib").onclick = () => { set.vib = !set.vib; ls.set('sc.set', set); buzz(30); toTitle() };
$("#bMenu").onclick = () => { save(); toTitle() };
$("#tabStock").onclick = () => { tab = "stock"; renderPrep() };
$("#tabUp").onclick = () => { tab = "up"; renderPrep() };
$("#bOpen").onclick = () => { if (!usedSlots(S) && !confirm("貨架是空的，客人會全部走掉。照樣開門？")) return; ac(); openDay(S); save(); $("#log").innerHTML = ""; runDay() };
document.addEventListener("visibilitychange", () => { if (document.hidden) save() });

/* ---------- 排行榜：全站共用 pg-board.js（主榜＝自由挑戰 scratch，今日挑戰小榜＝scratch_d） ---------- */
// 舊版暱稱／裝置編號搬到全站共用的 pg.nick／pg.dev
if (!localStorage.getItem('pg.nick') && ls.get('sc.nick', '')) ls.set('pg.nick', ls.get('sc.nick', ''));
if (!localStorage.getItem('pg.dev') && localStorage.getItem('sc.dev')) localStorage.setItem('pg.dev', ls.get('sc.dev', ''));

// 測試用：直接把目前這張刮開
window.__sc = { get S() { return S }, reveal() { if (!SC || SC.done) return false; SC.got = SC.need.slice(); checkDone(); return true } };
toTitle();

/* ---------- 成品圖（分享用） ---------- */
let RES = null;
function shPic() {
  if (!RES) return null; const c = document.createElement("canvas"); c.width = 540; c.height = 540; const x = c.getContext("2d");
  const bg = x.createLinearGradient(0, 0, 0, 540); bg.addColorStop(0, "#2b1238"); bg.addColorStop(1, "#5a2a3a"); x.fillStyle = bg; x.fillRect(0, 0, 540, 540);
  x.fillStyle = "#ff4f6e"; x.beginPath(); x.roundRect(40, 30, 460, 70, 16); x.fill(); x.fillStyle = "#fff"; x.font = "900 38px sans-serif"; x.textAlign = "center"; x.fillText("刮刮樂老闆" + (RES.daily ? " 今日挑戰" : ""), 270, 79);
  x.fillStyle = "#c9ced6"; x.beginPath(); x.roundRect(90, 140, 360, 200, 18); x.fill(); x.fillStyle = "#3a1d00"; x.font = "900 74px sans-serif"; x.fillText(fmt(RES.score), 270, 255);
  x.font = "700 28px sans-serif"; x.fillText("7 天後總資產", 270, 305);
  x.fillStyle = "#ffc93c"; x.font = "900 34px sans-serif"; x.fillText("🎟 你也來開一間？", 270, 430); return c;
}
const setPic = () => { if (window.PGBoard) { PGBoard.pics.scratch = shPic; PGBoard.pics.scratch_d = shPic } }; setPic(); addEventListener("load", setPic);
