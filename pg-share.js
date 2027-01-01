/* 全站共用分享：一張 1080×1350 的圖（成績或首頁宣傳圖，右下角有 QR）＋一句話＋網址。
 * pg-board.js 在結算時自動載入，首頁直接載入；遊戲不用自己接。
 *   PGShare.make({ id, name, val, badge, url, nick, pic }) → Promise<Blob>   pic＝遊戲自己的成品圖 canvas（選填）
 *   PGShare.promo(games) → Promise<Blob>   首頁宣傳圖
 *   PGShare.send({ text, url, blob, file }) → 手機開分享選單；電腦或失敗時跳小窗（預覽、複製、下載）
 * 每款的玩笑句在 LINES，改句子改這裡就好。 */
(function (root) {
  'use strict';
  if (root.PGShare) return;
  const LINES = {
    pore: '這顆鼻頭我清的，有沒有比較亮',
    bento: '這個便當一百塊，你會買嗎',
    goldfish: '老闆說下次不要再來了',
    boba: '我開的手搖店，你敢喝嗎',
    pool: '撞球間的阿伯看到我都不講話',
    chunlian: '這張春聯你家敢貼嗎',
    zombie: '隔壁菜園的阿嬤在找我',
    golf: '這一桿我練了三年（並沒有）',
    balloon: '射氣球的老闆開始收攤了',
    unbox: '說好這個月不再買了',
    metro: '再擠一下，裡面還有位子',
    lineup: '這個陣容給我帶，會被球迷罵嗎',
    scrape: '我家地板都沒這麼乾淨',
    shrimp: '吃到飽的蝦都是我剝的',
    scooter: '媽，我騎車真的很小心',
    shake: '搖成這樣，珍珠有沒有意見',
    apple: '蘋果皮沒斷，桃花會來嗎',
    trash: '倒垃圾的音樂一響，我就起跑',
    wash: '鄰居問我一次收多少錢',
    film: '貼膜有氣泡，算誰的',
    ring: '大娃娃我套的，現在沒地方放',
    pancake: '這張蔥抓餅，你要加蛋嗎',
    ear: '掏完耳朵，終於聽到我媽叫我',
    mosquito: '半夜三點，我跟一隻蚊子吵架',
    price: '買菜不用看標價的人就是我',
    wire: '耳機線放口袋，到底誰打的結',
    claw: '夾不到不是爪子鬆，是你手氣差',
    joss: '祖先說這次收到很多',
    dishes: '碗我洗了，這次換誰',
    scratch: '刮刮樂不是我中的，是客人中的',
    onestroke: '一筆畫完台灣，中間沒有偷抬手',
    eggcake: '雞蛋糕會飛，你接得住嗎',
    zongzi: '南部粽還是北部粽，先吵再說',
    breakfast: '帥哥美女，今天一樣嗎',
    stirfry: '老闆，我們這桌的菜呢',
    pachi: '再一顆就好，這次一定中',
    parking: '機車停成這樣，誰的車出不來',
    yuelao: '神明點頭了，換你來問',
    restock: '店員說牛奶要拿後面的，被我聽到了',
    ktv: '這支舞步你跟得上嗎',
    gomoku: '公園阿伯等級的五子棋',
    go9: '圍棋我不會，但我贏了',
    betel: '老闆，一樣的，你懂我',
    tiltmaze: '手機轉成這樣，捷運上的人都在看我',
    parade: '神明出巡，妖怪讓路',
    drumfight: '我打鼓，妖怪自己跑掉',
    snakeevo: '這條蛇吃完長得有點奇怪',
    sudoku: '說好只解一題就睡覺',
    drawline: '畫得很醜，但是球進了',
    iceslide: '滑下去就停不下來，跟我存錢一樣',
    gemrpg: '本來只想消三顆寶石',
    circuit: '燈亮了，水電師傅可以回去了',
    battleship: '你的船我猜在左上角',
    parkour: '樓下鄰居問屋頂在吵什麼',
    tiaoqi: '跳棋我讓你先，結果一樣',
    xiangqi: '將軍！阿公教的',
    wordchain: '接不下去的人請喝飲料',
    wordblock: '國文老師看到會感動',
    origami: '紙飛機以外，我還會折這個',
    dungeonlord: '勇者來一個，我收一個',
    reversi: '角落是我的，其他隨便你',
    bomber: '爆米花好了，小心後面',
    siege: '對面攤位今天提早收攤',
    cardtower: '一手小吃打到頂樓',
    towermaze: '小鬼到現在還沒找到出口',
    autochess: '我請的陣頭，會自己打架',
    miner: '一整天都在勾石頭，老闆還說我不努力',
    stairs: '我一路往下，跟我的存款一樣',
    volley: '我體重是優勢，殺球特別重',
    fly: '我被撞飛的距離，比我上班通勤還遠',
    snow: '砸倒一整隊，回家還被媽媽罵衣服濕掉',
    mines: '第一下就踩到，我懷疑這台電腦針對我',
    bubble: '我射了一百發，天花板比我先放棄',
    marble: '差一顆就連鎖，石獅也替我嘆氣',
    bigfish: '吃到全海都怕我，結果被水母電到',
    freecell: '差一張就全上了，卡在一張紅心 7',
    hearts: '黑桃 Q 又傳回我手上，這就是人生',
    brawl: '藍白拖都打飛了，老大還站著',
    tank: '旗台被自己打掉，隊長請大家吃便當',
    beans: '被狗追了一整晚，魚乾一口都沒吃到',
    blocks: '阿嬤家浴室的花磚，我一塊都沒浪費',
    brick: '阿公的老厝我一塊磚都沒留，但都是用球敲的',
    crates: '供品擺好了，神明還沒來，我先腰痠了',
    estate: '我在墾丁蓋了五層樓，結果自己一次都沒踩到',
    squad: '魔王都打完了，打卡還是晚了一分鐘'
  };

  /* ---------- QR code（固定版本 4、容錯 L、位元組模式，最多 78 bytes；自己產生，不連外部服務） ---------- */
  function qr(text) {
    const N = 33, D = 80, E = 20, bytes = [...new TextEncoder().encode(text)]; if (bytes.length > 78) return null;
    const bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1) };
    put(4, 4); put(bytes.length, 8); bytes.forEach(b => put(b, 8)); put(0, Math.min(4, D * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const d = []; for (let i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0; d.length < D; p++) d.push(p % 2 ? 17 : 236);
    const ex = [], lg = []; for (let i = 0, x = 1; i < 255; i++) { ex[i] = x; lg[x] = i; x <<= 1; if (x > 255) x ^= 285 }
    const mul = (a, b) => a && b ? ex[(lg[a] + lg[b]) % 255] : 0;
    let g = [1]; for (let i = 0; i < E; i++) { const n = Array(g.length + 1).fill(0); g.forEach((c, j) => { n[j] ^= c; n[j + 1] ^= mul(c, ex[i]) }); g = n }
    const r = d.concat(Array(E).fill(0)); for (let i = 0; i < D; i++) { const c = r[i]; if (c) g.forEach((v, j) => { r[i + j] ^= mul(v, c) }) }
    const all = d.concat(r.slice(D)), base = Array.from({ length: N }, () => Array(N).fill(null));
    const set = (y, x, v) => { if (y >= 0 && x >= 0 && y < N && x < N) base[y][x] = v ? 1 : 0 };
    for (const [y, x] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) { const m = Math.max(Math.abs(i - 3), Math.abs(j - 3)); set(y + i, x + j, m !== 2 && m !== 4) }
    for (let i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0) }
    for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) set(26 + i, 26 + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
    const fmt = (m, k) => { let v = (1 << 3 | k) << 10, t = v; for (let i = 14; i >= 10; i--) if (t >> i & 1) t ^= 0x537 << (i - 10); v = (v | t) ^ 0x5412;
      const b = i => v >> i & 1, p = (y, x, w) => { m[y][x] = w };
      for (let i = 0; i < 6; i++) p(i, 8, b(i)); p(7, 8, b(6)); p(8, 8, b(7)); p(8, 7, b(8)); for (let i = 9; i < 15; i++) p(8, 14 - i, b(i));
      for (let i = 0; i < 8; i++) p(8, N - 1 - i, b(i)); for (let i = 8; i < 15; i++) p(N - 15 + i, 8, b(i)); p(N - 8, 8, 1) };
    fmt(base, 0);
    const M = [(y, x) => (y + x) % 2, y => y % 2, (y, x) => x % 3, (y, x) => (y + x) % 3, (y, x) => ((y >> 1) + (x / 3 | 0)) % 2, (y, x) => y * x % 2 + y * x % 3, (y, x) => (y * x % 2 + y * x % 3) % 2, (y, x) => ((y + x) % 2 + y * x % 3) % 2];
    let best = null, low = Infinity;
    M.forEach((f, k) => {
      const m = base.map(a => a.slice()); let i = 0, up = true;
      for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let s = 0; s < N; s++) { const y = up ? N - 1 - s : s; for (const x of [c, c - 1]) if (base[y][x] === null) { const v = i < all.length * 8 ? all[i >> 3] >> (7 - i % 8) & 1 : 0; i++; m[y][x] = v ^ (f(y, x) === 0 ? 1 : 0) } } up = !up }
      fmt(m, k);
      let s = 0, dark = 0; const lines = m.concat(m[0].map((_, x) => m.map(a => a[x])));   // 罰分：長條、方塊、像定位點的花紋、黑白比例
      for (const l of lines) { const t = l.join(''); (t.match(/0{5,}|1{5,}/g) || []).forEach(z => { s += z.length - 2 }); for (let j = 0; j < N - 10; j++) { const z = t.substr(j, 11); if (z === '10111010000' || z === '00001011101') s += 40 } }
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { dark += m[y][x]; if (y && x && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3 }
      s += Math.floor(Math.abs(dark / N / N - .5) * 20) * 10; if (s < low) { low = s; best = m }
    });
    return best;
  }

  /* ---------- 圖 ---------- */
  const W = 1080, H = 1350, PX = '"Cubic11","PingFang TC","Noto Sans TC",system-ui,sans-serif', BG = '#14121f', HOT = '#ffd84a', INK = '#f1eefb', MUT = '#b3adca';
  const me = typeof document !== 'undefined' && document.currentScript, BASE = me ? me.src.replace(/pg-share\.js.*$/, '') : '/';
  const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src });
  const font = t => { try { return Promise.race([document.fonts.load('48px Cubic11', t), new Promise(r => setTimeout(r, 2500))]).catch(() => {}) } catch (e) { return Promise.resolve() } };
  const blob = c => new Promise(r => c.toBlob(r, 'image/png'));
  function canvas() { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = BG; x.fillRect(0, 0, W, H); return [c, x] }
  function text(x, t, cx, y, size, w, color, align) { x.textAlign = align || 'center'; x.fillStyle = color; do { x.font = `400 ${size}px ${PX}`; size -= 2 } while (x.measureText(t).width > w && size > 22); x.fillText(t, cx, y) }
  function card(x, im, X, Y, w, h, sh) { x.fillStyle = HOT; x.fillRect(X + sh, Y + sh, w, h); x.fillStyle = INK; x.fillRect(X - 6, Y - 6, w + 12, h + 12); if (im) x.drawImage(im, X, Y, w, h) }
  function foot(x, url, l1, l2) {   // 下方 170px：左邊文字、右邊 QR
    const m = qr(url), s = 5, q = m ? (m.length + 8) * s : 0, X = W - 48 - q, Y = H - 26 - q;
    if (m) { x.fillStyle = '#fff'; x.fillRect(X, Y, q, q); x.fillStyle = '#000'; m.forEach((r, i) => r.forEach((v, j) => { if (v) x.fillRect(X + (j + 4) * s, Y + (i + 4) * s, s, s) })) }
    text(x, l1, 48, H - 138, 44, X - 80, INK, 'left'); text(x, l2, 48, H - 72, 36, X - 80, MUT, 'left');
  }
  async function make(o) {
    const line = LINES[o.id] || '', who = o.nick ? o.nick + ' 的成績' : '換你來挑戰', addr = 'playgroundtw.com/' + o.id;
    await font(line + o.name + o.val + (o.badge || '') + who + addr);
    const [c, x] = canvas();
    if (o.pic) {   // 遊戲自己的成品圖：等比縮小放進框，下面留給 QR
      const k = Math.min(960 / o.pic.width, 1060 / o.pic.height), w = Math.round(o.pic.width * k), h = Math.round(o.pic.height * k);
      card(x, o.pic, Math.round((W - w) / 2), 28, w, h, 14);
    } else {
      const im = await img(BASE + 'covers/' + o.id + '.webp'); x.imageSmoothingEnabled = true;
      text(x, o.name, W / 2, 106, 72, 980, INK);
      card(x, im, 280, 150, 520, 520, 16);
      if (line) text(x, '「' + line + '」', W / 2, 792, 54, 980, INK);
      text(x, o.val, W / 2, 960, 136, 980, HOT);
      if (o.badge) text(x, o.badge, W / 2, 1050, 48, 980, INK);
    }
    foot(x, o.url, who, addr); return blob(c);
  }
  async function promo(games) {
    const ids = ['mosquito', 'goldfish', 'claw', 'life', 'ktv', 'pancake', 'trash', 'joss'], t1 = '手機打開就能玩', t2 = `${games || 80} 款台灣味小遊戲，免下載`;
    await font('Playground掃描進來玩' + t1 + t2 + 'playgroundtw.com');
    const ims = await Promise.all(ids.map(i => img(BASE + 'covers/' + i + '.webp'))), [c, x] = canvas();
    text(x, 'Playground', W / 2, 112, 92, 980, HOT); text(x, t1, W / 2, 190, 54, 980, INK);
    ims.forEach((im, i) => card(x, im, 93 + i % 3 * 318, 236 + (i / 3 | 0) * 296, 258, 258, 8));
    foot(x, 'https://playgroundtw.com/', t2, 'playgroundtw.com'); return blob(c);
  }

  /* ---------- 送出 ---------- */
  const phone = () => !!(root.matchMedia && matchMedia('(pointer:coarse)').matches);
  async function copy(t) {
    try { await navigator.clipboard.writeText(t); return true } catch (e) {}
    const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; (document.querySelector('dialog[open]') || document.body).append(a); a.select();
    try { return document.execCommand('copy') } catch (e) { return false } finally { a.remove() }
  }
  // LINE 的官方參數：點開直接用手機瀏覽器，存檔和成績才不會困在 LINE 裡（其他 App 會忽略它）
  const ext = u => /openExternalBrowser=/.test(u) ? u : u + (u.includes('?') ? '&' : '?') + 'openExternalBrowser=1';
  async function send(o) {
    o = Object.assign({}, o, { url: ext(o.url) });
    const all = o.text + '\n' + o.url, f = o.blob && typeof File === 'function' && new File([o.blob], o.file + '.png', { type: 'image/png' });
    if (phone() && navigator.share) {   // 網址寫進文字裡：有些 App 收到圖就不理 url 欄位
      try { await navigator.share(f && navigator.canShare && navigator.canShare({ files: [f] }) ? { files: [f], text: all } : { text: o.text, url: o.url }); return } catch (e) { if (e.name === 'AbortError') return }
    }
    dialog(o, all);
  }
  function css() {
    if (document.getElementById('pgs-css')) return; const s = document.createElement('style'); s.id = 'pgs-css';
    s.textContent = `@font-face{font-family:"Cubic11";src:url("https://cdn.jsdelivr.net/gh/ACh-K/Cubic-11@1.500/fonts/web/Cubic_11.woff2") format("woff2");font-display:swap}
.pgs{box-sizing:border-box;border:2px solid #2a2320;border-radius:0;padding:16px;margin:auto;width:min(360px,calc(100vw - 32px));max-height:calc(100dvh - 24px);overflow:auto;background:#fffaf3;color:#2a2320;box-shadow:6px 6px 0 #2a2320;font:600 15px/1.5 system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif;text-align:center}
.pgs::backdrop{background:rgba(0,0,0,.6)}.pgs h2{margin:0 0 8px;font:400 22px/1.4 ${PX};color:inherit}.pgs p{margin:0 0 12px;white-space:pre-line;color:inherit;overflow-wrap:anywhere}
.pgs img{display:block;width:auto;max-width:100%;max-height:46dvh;margin:0 auto 12px;border:2px solid #2a2320}
.pgs button,.pgs a{box-sizing:border-box;display:block;width:100%;min-height:44px;margin:8px 0 0;padding:9px 12px;border:2px solid #2a2320;border-radius:0;background:#fff;color:#2a2320;font:400 16px/1.4 ${PX};text-decoration:none;cursor:pointer}
.pgs .hot{background:#2a2320;color:#fff}.pgs :focus-visible{outline:3px solid #3b6cff;outline-offset:2px}`;
    document.head.append(s);
  }
  /** 小窗：title、內文、圖片網址、按鈕 [文字, 動作(按鈕, 關閉), 主要?]；關閉後把焦點還回去 */
  function box(title, body, src, btns) {
    css(); document.querySelectorAll('.pgs').forEach(d => d.remove());
    const back = document.activeElement, d = document.createElement('dialog'), h = document.createElement('h2'), close = () => d.close ? d.close() : d.remove();
    d.className = 'pgs'; h.textContent = title; h.id = 'pgs-h'; d.setAttribute('aria-labelledby', 'pgs-h'); d.append(h);
    if (src) { const i = new Image(); i.alt = '分享圖預覽（手機可長按存圖或複製）'; i.src = src; d.append(i) }
    if (body) { const p = document.createElement('p'); p.textContent = body; d.append(p) }
    btns.forEach(([t, fn, hot]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (hot) b.className = 'hot'; b.onclick = () => fn(b, close); d.append(b) });
    // 遊戲常在 document 聽鍵盤和點擊：小窗裡的操作不要傳出去
    ['keydown', 'keyup', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'].forEach(n => d.addEventListener(n, e => e.stopPropagation()));
    d.addEventListener('click', e => { if (e.target === d) close() });
    d.addEventListener('close', () => { d.remove(); if (src) URL.revokeObjectURL(src); if (back && back.focus) back.focus({ preventScroll: true }) });
    document.body.append(d); d.showModal ? d.showModal() : d.setAttribute('open', ''); return d;
  }
  // 複製圖片：Chrome、Edge、Safari 都支援；Safari 要在點擊當下就把 Promise 交給剪貼簿
  const canCopyPic = () => !!(root.ClipboardItem && navigator.clipboard && navigator.clipboard.write);
  async function copyPic(b) { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': Promise.resolve(b) })]); return true } catch (e) { return false } }
  function dialog(o, all) {
    const b = [];
    if (o.blob && canCopyPic()) b.push(['複製圖片', async t => { t.textContent = await copyPic(o.blob) ? '已複製圖片，去貼上（網址在圖上 QR）' : '這個瀏覽器不能複製圖片，請用下載' }, true]);
    b.push(['複製文字和連結', async t => { t.textContent = await copy(all) ? '已複製，去貼給朋友' : '複製失敗，請手動選取上面的文字' }, !b.length]);
    if (o.blob) b.push(['下載圖片', t => { const a = document.createElement('a'), u = URL.createObjectURL(o.blob); a.href = u; a.download = o.file + '.png'; a.hidden = true; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); t.textContent = '已下載' }]);
    b.push(['關閉', (t, close) => close()]);
    box('分享', all, o.blob && URL.createObjectURL(o.blob), b);
  }
  root.PGShare = { LINES, qr, make, promo, send, box };
})(typeof window !== 'undefined' ? window : globalThis);
