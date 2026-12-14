// 小吃爬塔：規則、卡牌、敵人、地圖（Node／頁面共用，全部確定性：同種子＋同選擇＝同結果）
(function (root) {
  'use strict';
  /* ---------- 亂數 ---------- */
  function rnd(r) { let t = (r.rs = (r.rs + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const ri = (r, a, b) => a + Math.floor(rnd(r) * (b - a + 1));
  const pick = (r, a) => a[Math.floor(rnd(r) * a.length)];
  function shuffle(r, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(r) * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  function wpick(r, w) { let s = 0; for (const k in w) s += w[k]; let x = rnd(r) * s; for (const k in w) { x -= w[k]; if (x < 0) return k } return Object.keys(w)[0] }
  function seedOf(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h | 0 }

  /* ---------- 狀態 ---------- */
  const ST = {
    str: ['火力', '攻擊每段多造成 1 傷害（每層）'], dex: ['穩手', '卡牌給的格擋多 1（每層）'],
    weak: ['軟爛', '造成的攻擊傷害少 25%，回合結束減 1'], vuln: ['破皮', '受到的攻擊傷害多 50%，回合結束減 1'],
    burn: ['燙傷', '回合開始失去等量生命（無視格擋），然後減 1'], thorn: ['刺', '被攻擊時反彈等量傷害'],
    ritual: ['越吃越壯', '每回合結束獲得等量火力'],
    p_heat: ['加大火', '每回合開始獲得等量火力'], p_burnplus: ['餘燼', '每次給予燙傷時多給等量'],
    p_exblk: ['老油再用', '每消耗一張牌，獲得等量格擋'], p_burnTick: ['祖傳醬料', '回合結束，全體敵人燙傷加等量'],
    p_pearlTurn: ['椰果', '每回合開始獲得等量珍珠'], p_pearlBlk: ['珍珠塔', '回合結束，每顆珍珠給等量格擋'],
    p_energy: ['店長', '每回合多等量能量'], p_draw: ['外場支援', '每回合多抽等量張'],
  };
  const DEBUFF = { weak: 1, vuln: 1, burn: 1 };

  /* ---------- 卡牌 ---------- */
  // t: atk 攻擊／skl 技能／pow 能力／junk 廢牌；r: s 起始 c 普通 u 少見 r 稀有；o(u)＝效果（u＝已升級）
  // 效果：d 傷害[n,段數,火力倍率]、da 全體、b 格擋、dr 抽、e 能量、ap 給目標狀態、aa 給全體、me 自己狀態、hp 回血、lose 失血、pe 得珍珠、sp 花珍珠、x 消耗、add 加牌到棄牌堆、fn 特殊
  const C = {};
  function card(ch, id, n, c, t, r, o, ex) { C[id] = Object.assign({ id, ch, n, c, t, r, o }, ex || {}) }
  // —— 鹽酥雞師傅：火力、燙傷、消耗
  card('chef', 'c_strike', '下鍋', 1, 'atk', 's', u => [['d', u ? 9 : 6]]);
  card('chef', 'c_def', '撈網擋', 1, 'skl', 's', u => [['b', u ? 8 : 5]]);
  card('chef', 'c_bash', '大火快炸', 2, 'atk', 's', u => [['d', u ? 10 : 8], ['ap', 'vuln', u ? 3 : 2]]);
  card('chef', 'c_crisp', '炸得酥', 1, 'atk', 'c', u => [['d', u ? 10 : 9], ['dr', u ? 2 : 1]]);
  card('chef', 'c_pepper', '撒胡椒', 1, 'atk', 'c', u => [['d', u ? 9 : 7], ['ap', 'weak', u ? 2 : 1]]);
  card('chef', 'c_basil', '九層塔', 0, 'atk', 'c', u => [['d', u ? 5 : 3], ['ap', 'burn', u ? 3 : 2]]);
  card('chef', 'c_double', '回鍋炸', 1, 'atk', 'c', u => [['d', u ? 7 : 5, 2]]);
  card('chef', 'c_cleave', '一鍋炸', 1, 'atk', 'c', u => [['da', u ? 11 : 8]]);
  card('chef', 'c_lid', '鍋蓋擋', 1, 'skl', 'c', u => [['b', u ? 9 : 6], ['dr', 1]]);
  card('chef', 'c_oil', '潑熱油', 1, 'skl', 'c', u => [['aa', 'burn', u ? 5 : 3]]);
  card('chef', 'c_skewer', '竹籤串', 1, 'atk', 'c', u => [['d', u ? 4 : 3, 3]]);
  card('chef', 'c_salt', '灑鹽', 0, 'skl', 'c', u => [['ap', 'vuln', u ? 2 : 1], ['dr', 1]]);
  card('chef', 'c_heavy', '大鐵勺', 2, 'atk', 'c', u => [['d', 14, 1, u ? 5 : 3]]);
  card('chef', 'c_batter', '裹粉', 1, 'skl', 'c', u => [['b', u ? 8 : 6], ['ap', 'weak', u ? 2 : 1]]);
  card('chef', 'c_flip', '翻面', 1, 'atk', 'c', u => [['d', u ? 10 : 8], ['b', u ? 7 : 5]]);
  card('chef', 'c_fire', '加大火', 1, 'pow', 'u', u => u ? [['me', 'str', 1], ['me', 'p_heat', 1]] : [['me', 'p_heat', 1]]);
  card('chef', 'c_flame', '爆炒', 2, 'atk', 'u', u => [['da', u ? 12 : 9], ['aa', 'burn', u ? 3 : 2]]);
  card('chef', 'c_spice', '椒鹽爆香', 1, 'atk', 'u', u => [['d', u ? 8 : 5], ['fn', 'dblBurn']]);
  card('chef', 'c_vent', '抽油煙機', 1, 'skl', 'u', u => [['b', u ? 15 : 11]]);
  card('chef', 'c_tongs', '長夾', 1, 'atk', 'u', u => [['d', u ? 13 : 10], ['fn', 'ifVuln']]);
  card('chef', 'c_rage', '火氣上來', 0, 'skl', 'u', u => [['lose', 3], ['me', 'str', u ? 3 : 2], ['x']]);
  card('chef', 'c_crack', '油爆', 1, 'atk', 'u', u => [['d', u ? 7 : 4], ['fn', 'burstBurn']]);
  card('chef', 'c_drain', '清油槽', 1, 'skl', 'u', u => [['fn', 'exhHand', u ? 7 : 5]]);
  card('chef', 'c_reuse', '老油再用', 1, 'pow', 'u', u => [['me', 'p_exblk', u ? 4 : 3]]);
  card('chef', 'c_snack', '偷吃一塊', 0, 'skl', 'u', u => [['dr', u ? 3 : 2], ['x']]);
  card('chef', 'c_soak', '浸滷汁', 1, 'skl', 'u', u => [['ap', 'burn', u ? 9 : 6]]);
  card('chef', 'c_rush', '尖峰時段', 1, 'atk', 'u', u => [['d', u ? 3 : 2, 4]]);
  card('chef', 'c_ember', '餘燼', 1, 'pow', 'u', u => [['me', 'p_burnplus', u ? 2 : 1]]);
  card('chef', 'c_burnall', '全部下鍋', 1, 'skl', 'u', u => [['fn', 'burnAll'], ...(u ? [] : [['x']])]);
  card('chef', 'c_inferno', '爆鍋', 3, 'atk', 'r', u => [['da', 18], ['aa', 'vuln', 1]], { cu: 2 });
  card('chef', 'c_master', '老師傅手藝', 1, 'skl', 'r', u => [['fn', 'strDouble'], ...(u ? [] : [['x']])]);
  card('chef', 'c_feast', '吃到飽', 2, 'atk', 'r', u => [['d', u ? 12 : 10], ['fn', 'feed', u ? 4 : 3], ['x']]);
  card('chef', 'c_slam', '鐵鍋撞', 1, 'atk', 'r', u => [['fn', 'bodyslam']], { cu: 0 });
  card('chef', 'c_secret', '祖傳醬料', 2, 'pow', 'r', u => [['me', 'p_burnTick', u ? 3 : 2]]);
  card('chef', 'c_pyre', '整鍋倒進去', 2, 'atk', 'r', u => [['fn', 'perExh', u ? 7 : 5]]);
  // —— 珍奶店員：珍珠、格擋、抽牌
  card('boba', 'b_strike', '搖杯擊', 1, 'atk', 's', u => [['d', u ? 9 : 6]]);
  card('boba', 'b_def', '杯蓋擋', 1, 'skl', 's', u => [['b', u ? 8 : 5]]);
  card('boba', 'b_pearl', '加珍珠', 1, 'skl', 's', u => [['pe', u ? 4 : 3], ['b', u ? 5 : 3]]);
  card('boba', 'b_straw', '吸管戳', 1, 'atk', 'c', u => [['d', u ? 10 : 7], ['pe', 1]]);
  card('boba', 'b_shake', '狂搖', 1, 'atk', 'c', u => [['d', u ? 6 : 4, 2]]);
  card('boba', 'b_ice', '加冰塊', 1, 'skl', 'c', u => [['b', u ? 10 : 7], ['dr', 1]]);
  card('boba', 'b_sugar', '全糖', 0, 'skl', 'c', u => [['pe', u ? 3 : 2]]);
  card('boba', 'b_toss', '甩杯', 1, 'atk', 'c', u => [['da', u ? 9 : 6]]);
  card('boba', 'b_seal', '封膜', 1, 'skl', 'c', u => [['b', u ? 10 : 7], ['pe', 1]]);
  card('boba', 'b_tapioca', '珍珠彈', 1, 'atk', 'c', u => [['sp', 2], ['d', u ? 18 : 14]], { need: 2 });
  card('boba', 'b_milk', '奶蓋', 1, 'skl', 'c', u => [['b', u ? 7 : 5], ['ap', 'weak', u ? 2 : 1]]);
  card('boba', 'b_order', '接單', 1, 'skl', 'c', u => [['dr', u ? 3 : 2], ['pe', 1]]);
  card('boba', 'b_cup', '大杯', 2, 'atk', 'c', u => [['d', u ? 18 : 14], ['pe', u ? 3 : 2]]);
  card('boba', 'b_rush', '外送', 0, 'atk', 'c', u => [['d', u ? 6 : 4], ['dr', 1]]);
  card('boba', 'b_queue', '排隊', 1, 'skl', 'c', u => [['b', u ? 6 : 4], ['fn', 'blkPerPearl', 1]]);
  card('boba', 'b_chug', '一口乾', 1, 'atk', 'u', u => [['fn', 'perPearlD', u ? 6 : 4]]);
  card('boba', 'b_wall', '珍珠牆', 1, 'skl', 'u', u => [['fn', 'perPearlB', u ? 4 : 3]]);
  card('boba', 'b_jelly', '加椰果', 1, 'pow', 'u', u => [['me', 'p_pearlTurn', u ? 2 : 1]]);
  card('boba', 'b_cold', '去冰', 1, 'pow', 'u', u => [['me', 'dex', u ? 3 : 2]]);
  card('boba', 'b_refill', '續杯', 1, 'skl', 'u', u => [['fn', 'pearlDouble']], { cu: 0 });
  card('boba', 'b_menu', '新品上市', 1, 'skl', 'u', u => [['dr', u ? 3 : 2], ['e', 1], ['x']]);
  card('boba', 'b_spill', '打翻', 1, 'atk', 'u', u => [['da', u ? 7 : 5], ['aa', 'weak', 1]]);
  card('boba', 'b_lid', '鎖死杯蓋', 2, 'skl', 'u', u => [['b', u ? 21 : 16]]);
  card('boba', 'b_boil', '煮珍珠', 1, 'skl', 'u', u => [['pe', u ? 5 : 3], ['dr', 1]]);
  card('boba', 'b_tip', '小費', 0, 'skl', 'u', u => [['sp', 3], ['e', 2], ...(u ? [['dr', 1]] : [])], { need: 3 });
  card('boba', 'b_thorn', '冰沙刺', 1, 'pow', 'u', u => [['me', 'thorn', u ? 4 : 3]]);
  card('boba', 'b_combo', '套餐', 2, 'atk', 'u', u => [['d', u ? 10 : 8, 2], ['pe', 2]]);
  card('boba', 'b_scoop', '撈珍珠', 1, 'skl', 'u', u => [['fn', 'pearlPerHand', u ? 2 : 0]]);
  card('boba', 'b_tower', '珍珠塔', 1, 'pow', 'r', u => [['me', 'p_pearlBlk', 1]], { cu: 0 });
  card('boba', 'b_storm', '搖到起泡', 2, 'atk', 'r', u => [['fn', 'hitPerPearl', u ? 3 : 2]]);
  card('boba', 'b_boss', '店長', 3, 'pow', 'r', u => [['me', 'p_energy', 1]], { cu: 2 });
  card('boba', 'b_half', '第二杯半價', 1, 'skl', 'r', u => [['pe', 5], ['dr', 2], ...(u ? [] : [['x']])]);
  card('boba', 'b_big', '特大杯', 2, 'atk', 'r', u => [['sp', 5], ['d', u ? 40 : 30]], { need: 5 });
  card('boba', 'b_vip', '黑卡會員', 2, 'skl', 'r', u => [['b', u ? 26 : 20], ['pe', 3], ['x']]);
  card('boba', 'b_help', '外場支援', 2, 'pow', 'r', u => [['me', 'p_draw', 1]], { cu: 1 });
  // 廢牌
  card('', 'j_slag', '焦渣', 0, 'junk', 'j', () => [], { d: '不能打出。回合結束時若在手上，失去 1 生命。' });

  const FN = {
    dblBurn: [n => '目標燙傷翻倍', (cb, t) => { if (t) t.st.burn = (t.st.burn || 0) * 2 }],
    ifVuln: [n => '目標有破皮：得 1 能量、抽 1 張', (cb, t) => { if (t && t.st.vuln > 0) { cb.en += 1; draw(cb, 1) } }],
    burstBurn: [n => '目標的燙傷立刻發作一次（不減層）', (cb, t) => { if (t && t.hp > 0 && t.st.burn) loseHpE(cb, t, t.st.burn) }],
    burnAll: [n => '全體敵人燙傷立刻發作一次（不減層）', cb => { for (const e of alive(cb)) if (e.st.burn) loseHpE(cb, e, e.st.burn) }],
    exhHand: [n => `消耗手上所有非攻擊牌，每張得 ${n} 格擋`, (cb, t, n) => { const keep = []; for (const k of cb.hand) { if (C[k.id].t === 'atk') keep.push(k); else { cb.pl.blk += n; exhaust(cb, k) } } cb.hand = keep }],
    strDouble: [n => '火力翻倍', cb => { cb.pl.st.str = (cb.pl.st.str || 0) * 2 }],
    feed: [n => `若打倒目標，最大生命 +${n}`, (cb, t, n) => { if (t && t.hp <= 0) { cb.run.maxHp += n; cb.run.hp += n } }],
    bodyslam: [n => '造成等於你格擋的傷害', (cb, t) => { if (t) dmgE(cb, t, cb.pl.blk) }],
    perExh: [n => `造成 ${n} 傷害，本場每消耗過一張牌再加 ${n}`, (cb, t, n) => { if (t) dmgE(cb, t, n * (1 + cb.exh.length)) }],
    blkPerPearl: [n => '每顆珍珠多 1 格擋', cb => { cb.pl.blk += cb.pearl }],
    perPearlD: [n => `喝光所有珍珠，每顆造成 ${n} 傷害（一段）`, (cb, t, n) => { const p = cb.pearl; cb.pearl = 0; if (t) dmgE(cb, t, n * p) }],
    perPearlB: [n => `用光所有珍珠，每顆得 ${n} 格擋`, (cb, t, n) => { cb.pl.blk += n * cb.pearl + (cb.pl.st.dex || 0); cb.pearl = 0 }],
    pearlDouble: [n => '珍珠翻倍', cb => { cb.pearl *= 2 }],
    pearlPerHand: [n => `手上每張牌得 1 顆珍珠${n ? `，再加 ${n}` : ''}`, (cb, t, n) => { cb.pearl += cb.hand.length + n }],
    hitPerPearl: [n => `每顆珍珠打一段 ${n} 傷害（不花珍珠）`, (cb, t, n) => { for (let i = 0; i < cb.pearl && t && t.hp > 0; i++) dmgE(cb, t, n) }],
  };
  const TGT_FN = { dblBurn: 1, ifVuln: 1, burstBurn: 1, feed: 1, bodyslam: 1, perExh: 1, perPearlD: 1, hitPerPearl: 1 };
  const ops = (id, up) => C[id].o(!!up);
  const cost = (id, up) => (up && C[id].cu != null) ? C[id].cu : C[id].c;
  const needsTarget = (id, up) => ops(id, up).some(o => o[0] === 'd' || o[0] === 'ap' || (o[0] === 'fn' && TGT_FN[o[1]]));
  function desc(id, up) {
    const d = C[id]; if (d.d) return d.d;
    const out = [];
    if (d.need) out.push(`需要 ${d.need} 顆珍珠`);
    for (const o of ops(id, up)) {
      const [k, a, b, c] = o;
      if (k === 'd') out.push(`造成 ${a} 傷害${b > 1 ? ` ×${b}` : ''}${c > 1 ? `（火力算 ${c} 倍）` : ''}`);
      else if (k === 'da') out.push(`對全體造成 ${a} 傷害`);
      else if (k === 'b') out.push(`獲得 ${a} 格擋`);
      else if (k === 'dr') out.push(`抽 ${a} 張`);
      else if (k === 'e') out.push(`獲得 ${a} 能量`);
      else if (k === 'ap') out.push(`給予 ${b} 層${ST[a][0]}`);
      else if (k === 'aa') out.push(`全體敵人 ${b} 層${ST[a][0]}`);
      else if (k === 'me') out.push(a.startsWith('p_') ? `${ST[a][1].replace('等量', b + ' ')}` : `獲得 ${b} 層${ST[a][0]}`);
      else if (k === 'hp') out.push(`回復 ${a} 生命`);
      else if (k === 'lose') out.push(`失去 ${a} 生命`);
      else if (k === 'pe') out.push(`獲得 ${a} 顆珍珠`);
      else if (k === 'sp') out.push(`花 ${a} 顆珍珠`);
      else if (k === 'fn') out.push(FN[a][0](b));
      else if (k === 'x') out.push('消耗');
    }
    return out.join('。');
  }

  /* ---------- 遺物 ---------- */
  const R = {
    oilpot: { n: '老油鍋', e: '🍳', d: '戰鬥結束回 6 生命', st: 'chef' },
    member: { n: '集點會員卡', e: '💳', d: '每場戰鬥開始獲得 3 顆珍珠', st: 'boba' },
    chili: { n: '辣椒粉', e: '🌶️', d: '戰鬥開始獲得 1 火力' },
    pepper: { n: '胡椒鹽罐', e: '🧂', d: '戰鬥開始全體敵人 1 層破皮' },
    iron: { n: '鐵板', e: '🍽️', d: '戰鬥開始獲得 10 格擋' },
    skewers: { n: '一把竹籤', e: '🥢', d: '戰鬥開始對全體造成 4 傷害' },
    cat: { n: '招財貓', e: '🐱', d: '戰鬥得到的銅板 +50%' },
    charm: { n: '平安符', e: '🧧', d: '撿起時最大生命 +10' },
    redbean: { n: '紅豆湯', e: '🥣', d: '休息時多回 12 生命' },
    icebox: { n: '冰塊盒', e: '🧊', d: '戰鬥開始獲得 1 穩手' },
    lantern: { n: '紙燈籠', e: '🏮', d: '每場第一回合多 1 能量' },
    stamp: { n: '集點章', e: '🔖', d: '每打出 10 張牌回 1 能量' },
    towel: { n: '毛巾', e: '🧣', d: '回合結束若沒有格擋，獲得 6 格擋' },
    coin: { n: '古銅錢', e: '🪙', d: '撿起時得 100 銅板' },
    herbtea: { n: '青草茶', e: '🍵', d: '每場第一次生命掉到一半以下，回 12 生命' },
    bell: { n: '廟口鈴鐺', e: '🔔', d: '每第 3 回合多抽 2 張' },
    bag: { n: '塑膠袋', e: '🛍️', d: '第一回合多抽 2 張' },
    // 魔王遺物（擇一）
    cooker: { n: '老電鍋', e: '🍚', d: '能量上限 +1；每場戰鬥抽牌堆多 2 張焦渣', boss: 1 },
    cart: { n: '夜市攤車', e: '🛒', d: '能量上限 +1；休息站不能回血', boss: 1 },
    sign: { n: '金招牌', e: '🪧', d: '能量上限 +1；商店東西貴 50%', boss: 1 },
    megaphone: { n: '大聲公', e: '📣', d: '每回合多抽 1 張', boss: 1 },
  };
  const has = (r, id) => r.relics.includes(id);
  function gainRelic(r, id) {
    if (has(r, id)) return; r.relics.push(id);
    if (id === 'charm') { r.maxHp += 10; r.hp += 10 }
    if (id === 'coin') r.gold += 100;
  }
  const maxEn = r => 3 + ['cooker', 'cart', 'sign'].filter(k => has(r, k)).length;

  /* ---------- 敵人 ---------- */
  // 招式：d 傷害×x、b 格擋、me 自己狀態、pl 給玩家狀態、ally 全體敵人狀態、add 塞廢牌到棄牌堆、heal
  const E = {
    cat: { n: '偷吃貓', e: '🐈', hp: [18, 22], mv: [{ n: '抓', d: 6 }, { n: '連抓', d: 3, x: 2 }, { n: '哈氣', pl: ['weak', 1], d: 3 }] },
    roach: { n: '大蟑螂', e: '🪳', hp: [13, 16], mv: [{ n: '振翅', me: ['str', 2] }, { n: '衝撞', d: 7 }], ai: { cycle: [0, 1, 1] } },
    rat: { n: '油膩老鼠', e: '🐀', hp: [15, 18], mv: [{ n: '咬', d: 5, pl: ['weak', 1] }, { n: '啃', d: 8 }] },
    bag: { n: '垃圾袋怪', e: '🗑️', hp: [30, 34], mv: [{ n: '甩', d: 10 }, { n: '套住', b: 8, pl: ['vuln', 1] }], ai: { cycle: [1, 0] } },
    sparrow: { n: '麻雀', e: '🐦', hp: [8, 10], mv: [{ n: '啄', d: 4 }, { n: '叫', me: ['str', 1] }] },
    snake: { n: '地頭蛇', e: '🐍', hp: [68, 72], mv: [{ n: '收保護費', d: 12 }, { n: '吐信', pl: ['weak', 2], me: ['str', 2] }, { n: '纏', d: 6, x: 2 }], ai: { cycle: [1, 0, 2] } },
    eater: { n: '大胃王', e: '🐷', hp: [82, 88], mv: [{ n: '狂吃', me: ['str', 3], b: 10 }, { n: '咬', d: 14 }, { n: '咬', d: 14 }], ai: { cycle: [0, 1, 2] } },
    dog: { n: '野狗', e: '🐕', hp: [23, 26], mv: [{ n: '咬', d: 7 }, { n: '吠', ally: ['str', 1] }] },
    bucket: { n: '炸雞桶魔', e: '🪣', hp: [140, 140], boss: 1, mv: [{ n: '油爆', d: 6, x: 3, add: ['j_slag', 1] }, { n: '沾粉', b: 15, me: ['str', 2] }, { n: '大火', d: 18 }], ai: { cycle: [1, 0, 2] } },
    // 第二幕
    tofu: { n: '臭豆腐精', e: '🟫', hp: [44, 48], mv: [{ n: '臭氣', d: 6, pl: ['weak', 2] }, { n: '燙口', d: 12 }] },
    candy: { n: '糖葫蘆兵', e: '🍡', hp: [36, 40], mv: [{ n: '刺', d: 4, x: 3 }, { n: '排隊', b: 10, me: ['str', 1] }] },
    takoyaki: { n: '章魚燒', e: '🐙', hp: [21, 24], mv: [{ n: '彈', d: 8 }, { n: '沾醬', d: 5, pl: ['vuln', 1] }] },
    oden: { n: '黑輪攤怪', e: '🍢', hp: [52, 58], mv: [{ n: '串', d: 13 }, { n: '滾湯', me: ['str', 3], b: 6 }], ai: { cycle: [1, 0, 0] } },
    pick: { n: '夜市扒手', e: '🦝', hp: [38, 42], mv: [{ n: '摸', d: 9, pl: ['weak', 1] }, { n: '撒沙', add: ['j_slag', 2], d: 5 }] },
    boss2: { n: '攤位霸主', e: '🦍', hp: [118, 124], mv: [{ n: '砸攤', d: 20 }, { n: '佔位', b: 15, me: ['str', 2] }, { n: '吆喝', pl: ['vuln', 2], d: 6 }], ai: { cycle: [2, 0, 1] } },
    twin: { n: '雙胞胎攤販', e: '👯', hp: [58, 62], mv: [{ n: '夾擊', d: 9 }, { n: '叫賣', ally: ['str', 2] }, { n: '推擠', d: 5, x: 2 }] },
    thug: { n: '夜市流氓', e: '😠', hp: [105, 112], mv: [{ n: '擺架子', me: ['ritual', 2] }, { n: '揍', d: 11 }, { n: '連揍', d: 5, x: 3 }], ai: { first: 0, cycle: [1, 2] } },
    omelet: { n: '蚵仔煎巨人', e: '🍳', hp: [230, 230], boss: 1, mv: [{ n: '蛋汁', pl: ['weak', 2], add: ['j_slag', 2], d: 8 }, { n: '鐵鏟', d: 9, x: 3 }, { n: '翻面', b: 25, me: ['str', 3] }, { n: '大鏟', d: 30 }], ai: { cycle: [0, 1, 2, 3] } },
    // 第三幕
    firecracker: { n: '鞭炮精', e: '🧨', hp: [48, 52], mv: [{ n: '炸', d: 16 }, { n: '點火', me: ['str', 2], add: ['j_slag', 1] }] },
    lion: { n: '石獅', e: '🦁', hp: [68, 74], mv: [{ n: '撲', d: 15, b: 10 }, { n: '吼', pl: ['weak', 2], d: 6 }, { n: '吼', pl: ['vuln', 2], d: 6 }] },
    incense: { n: '香爐鬼', e: '👻', hp: [58, 63], mv: [{ n: '煙', d: 8, x: 2, pl: ['weak', 1] }, { n: '聚香', b: 12, me: ['str', 2] }] },
    lamp: { n: '燈籠妖', e: '🏮', hp: [33, 37], mv: [{ n: '燒', d: 11 }, { n: '亮', b: 8, me: ['str', 2] }] },
    general: { n: '八將爺', e: '👺', hp: [165, 175], mv: [{ n: '踩步', me: ['str', 3], b: 15 }, { n: '持杖', d: 24 }, { n: '連打', d: 7, x: 4 }, { n: '瞪', pl: ['vuln', 3], d: 10 }], ai: { cycle: [0, 3, 1, 2] } },
    dragon: { n: '舞龍', e: '🐉', hp: [195, 205], mv: [{ n: '盤繞', d: 6, x: 5 }, { n: '吐珠', b: 20, ally: ['str', 3] }, { n: '撞', d: 26 }], ai: { cycle: [1, 0, 2] } },
    king: { n: '夜市之王', e: '👑', hp: [330, 330], boss: 1, mv: [{ n: '開市', me: ['ritual', 2], b: 30 }, { n: '叫價', d: 12, x: 3 }, { n: '收攤', pl: ['weak', 2], add: ['j_slag', 3], d: 10 }, { n: '王者一擊', d: 38 }, { n: '吆喝', pl: ['vuln', 2], d: 15 }], ai: { first: 0, cycle: [1, 2, 3, 4] } },
  };
  const ENC = {
    1: { easy: [['cat'], ['roach'], ['rat', 'sparrow']], norm: [['bag'], ['sparrow', 'sparrow', 'sparrow'], ['cat', 'roach'], ['rat', 'rat'], ['dog', 'sparrow']], elite: [['snake'], ['eater'], ['dog', 'dog', 'dog']], boss: ['bucket'] },
    2: { easy: [['tofu'], ['takoyaki', 'takoyaki'], ['candy']], norm: [['oden'], ['pick', 'takoyaki'], ['candy', 'tofu'], ['takoyaki', 'takoyaki', 'takoyaki'], ['pick', 'candy']], elite: [['boss2'], ['twin', 'twin'], ['thug']], boss: ['omelet'] },
    3: { easy: [['firecracker'], ['lamp', 'lamp'], ['incense']], norm: [['lion'], ['lamp', 'lamp', 'lamp'], ['firecracker', 'lamp'], ['incense', 'lamp'], ['lion', 'firecracker']], elite: [['general'], ['dragon'], ['lion', 'lion']], boss: ['king'] },
  };

  /* ---------- 角色 ---------- */
  const CH = {
    chef: { n: '鹽酥雞師傅', e: '👨‍🍳', hp: 80, relic: 'oilpot', deck: ['c_strike', 'c_strike', 'c_strike', 'c_strike', 'c_strike', 'c_def', 'c_def', 'c_def', 'c_def', 'c_bash'], d: '火力、燙傷、消耗。打得越久越燙。' },
    boba: { n: '珍奶店員', e: '🧋', hp: 72, relic: 'member', deck: ['b_strike', 'b_strike', 'b_strike', 'b_strike', 'b_strike', 'b_def', 'b_def', 'b_def', 'b_def', 'b_pearl'], d: '存珍珠、疊格擋、一口氣喝爆。' },
  };
  const pool = (ch, rar) => Object.values(C).filter(c => c.ch === ch && c.r === rar).map(c => c.id);

  /* ---------- 新一局 ---------- */
  let UID = 1;
  const mk = (id, up) => ({ id, up: up ? 1 : 0, u: UID++ });
  function newRun(ch, seed, daily) {
    const r = { v: 1, ch, seed, daily: daily || '', rs: seedOf(seed), hp: CH[ch].hp, maxHp: CH[ch].hp, gold: 99, deck: CH[ch].deck.map(id => mk(id)), relics: [], act: 1, row: -1, col: -1, map: null, kills: 0, elites: 0, bosses: 0, cleared: 0, removes: 0, scene: 'map', room: null, cb: null, won: false, over: false, log: [] };
    gainRelic(r, CH[ch].relic);
    r.map = genMap(r);
    return r;
  }
  function fixUid(r) { for (const k of r.deck) UID = Math.max(UID, k.u + 1) }

  /* ---------- 地圖 ---------- */
  const ROWS = 11;
  function genMap(r) {
    const rows = [];
    for (let i = 0; i < ROWS; i++) {
      const n = i === 0 ? 3 : ri(r, 2, 4), row = [];
      for (let j = 0; j < n; j++) row.push({ x: (j + 1) / (n + 1) + (rnd(r) - .5) * .08, t: 'F', to: [] });
      rows.push(row);
    }
    for (let i = 0; i < ROWS - 1; i++) {
      const A = rows[i], B = rows[i + 1];
      const near = x => { let b = 0; B.forEach((n, k) => { if (Math.abs(n.x - x) < Math.abs(B[b].x - x)) b = k }); return b };
      A.forEach(a => { a.to.push(near(a.x)) });
      B.forEach((b, k) => { if (!A.some(a => a.to.includes(k))) { let best = 0; A.forEach((a, j) => { if (Math.abs(a.x - b.x) < Math.abs(A[best].x - b.x)) best = j }); A[best].to.push(k) } });
      A.forEach((a, j) => { if (rnd(r) < .4) { const k = a.to[0] + (rnd(r) < .5 ? -1 : 1); if (k >= 0 && k < B.length && !a.to.includes(k)) { // 不交叉：左邊的點不能連到更右的點
        const ok = A.every((o, jj) => jj === j || (jj < j ? Math.max(...o.to) <= k : Math.min(...o.to) >= k)); if (ok) a.to.push(k) } } });
      A.forEach(a => a.to.sort((x, y) => x - y));
    }
    for (let i = 0; i < ROWS; i++) for (const nd of rows[i]) {
      if (i === 0) nd.t = 'F';
      else if (i === 5) nd.t = 'T';
      else if (i === ROWS - 1) nd.t = 'R';
      else { const w = { F: 46, '?': 22, $: i >= 2 ? 8 : 0, E: i >= 3 ? 13 : 0, R: i >= 4 && i !== 9 ? 11 : 0 }; nd.t = wpick(r, w) }
    }
    return rows;
  }
  const NODE = { F: ['⚔️', '戰鬥'], E: ['💀', '菁英'], '?': ['❓', '事件'], $: ['🪙', '商店'], R: ['🔥', '休息'], T: ['🎁', '寶箱'], B: ['👹', '魔王'] };
  function choices(r) {
    if (r.scene !== 'map') return [];
    if (r.row === -1) return r.map[0].map((_, j) => j);
    if (r.row === ROWS - 1) return ['B'];
    return r.map[r.row][r.col].to.slice();
  }
  const floorNo = r => (r.act - 1) * 12 + r.row + 1;

  /* ---------- 進房 ---------- */
  function enter(r, j) {
    const ok = choices(r); if (!ok.includes(j)) return false;
    if (j === 'B') { r.row = ROWS; r.col = 0; startFight(r, 'B'); return true }
    r.row++; r.col = j;
    const t = r.map[r.row][j].t;
    if (t === 'F') startFight(r, 'F');
    else if (t === 'E') startFight(r, 'E');
    else if (t === 'R') { r.scene = 'rest'; r.room = { t } }
    else if (t === '$') { r.scene = 'shop'; r.room = shopRoom(r) }
    else if (t === 'T') { r.scene = 'reward'; r.room = { t, gold: ri(r, 40, 60) * (r.act), relic: rollRelic(r), cards: [], taken: {} } }
    else if (t === '?') { const ev = rollEvent(r); r.scene = 'event'; r.room = { t, ev, done: null } }
    return true;
  }
  function rollRelic(r) { const a = Object.keys(R).filter(k => !R[k].boss && !R[k].st && !has(r, k)); return a.length ? pick(r, a) : null }

  /* ---------- 戰鬥 ---------- */
  function mkEnemy(r, id) { const d = E[id]; const hp = ri(r, d.hp[0], d.hp[1]); return { id, n: d.n, e: d.e, hp, max: hp, blk: 0, st: {}, t: 0, mi: -1, hist: [] } }
  function startFight(r, kind, list) {
    r.fights = (r.fights || 0) + 1;
    const P = ENC[r.act];
    if (!list) {
      if (kind === 'B') list = P.boss;
      else if (kind === 'E') list = pick(r, P.elite);
      else list = pick(r, (r.actFights || 0) < 2 ? P.easy : P.norm);
    }
    if (kind === 'F') r.actFights = (r.actFights || 0) + 1;
    r.scene = 'combat'; r.room = { t: kind };
    const cb = { kind, en: 0, turn: 0, played: 0, pearl: 0, hand: [], draw: [], disc: [], exh: [], pl: { blk: 0, st: {} }, es: list.map(id => mkEnemy(r, id)), won: false, lost: false, half: false };
    r.cb = cb; attach(r);
    cb.draw = shuffle(r, r.deck.map(k => ({ id: k.id, up: k.up, u: k.u })));
    if (has(r, 'cooker')) for (let i = 0; i < 2; i++) cb.draw.splice(ri(r, 0, cb.draw.length), 0, mk('j_slag'));
    for (const e of cb.es) pickIntent(cb, e);
    if (has(r, 'chili')) addSt(cb.pl, 'str', 1);
    if (has(r, 'icebox')) addSt(cb.pl, 'dex', 1);
    if (has(r, 'member')) cb.pearl += 3;
    if (has(r, 'pepper')) for (const e of cb.es) addSt(e, 'vuln', 1);
    startTurn(cb);
    if (has(r, 'iron')) cb.pl.blk += 10;
    if (has(r, 'skewers')) for (const e of alive(cb)) dmgE(cb, e, 4, 0, true);
    checkEnd(cb);
    return cb;
  }
  function attach(r) { if (r.cb) Object.defineProperty(r.cb, 'run', { value: r, enumerable: false, writable: true, configurable: true }); fixUid(r); return r }
  const alive = cb => cb.es.filter(e => e.hp > 0);
  function addSt(o, k, n) { o.st[k] = (o.st[k] || 0) + n; if (o.st[k] <= 0 && k !== 'str' && k !== 'dex') delete o.st[k] }
  function applyE(cb, e, k, n) { if (!e || e.hp <= 0) return; if (k === 'burn' && cb.pl.st.p_burnplus) n += cb.pl.st.p_burnplus; addSt(e, k, n) }
  function draw(cb, n) {
    const r = cb.run;
    for (let i = 0; i < n; i++) {
      if (cb.hand.length >= 10) return;
      if (!cb.draw.length) { if (!cb.disc.length) return; cb.draw = shuffle(r, cb.disc); cb.disc = [] }
      cb.hand.push(cb.draw.pop());
    }
  }
  function exhaust(cb, k) { cb.exh.push(k); if (cb.pl.st.p_exblk) cb.pl.blk += cb.pl.st.p_exblk }
  function startTurn(cb) {
    const r = cb.run, P = cb.pl; cb.turn++;
    P.blk = 0; cb.en = maxEn(r) + (P.st.p_energy || 0) + (cb.turn === 1 && has(r, 'lantern') ? 1 : 0);
    if (P.st.p_heat) addSt(P, 'str', P.st.p_heat);
    if (P.st.p_pearlTurn) cb.pearl += P.st.p_pearlTurn;
    let n = 5 + (P.st.p_draw || 0) + (has(r, 'megaphone') ? 1 : 0) + (cb.turn === 1 && has(r, 'bag') ? 2 : 0) + (cb.turn % 3 === 0 && has(r, 'bell') ? 2 : 0);
    draw(cb, n);
  }
  function hurtP(cb, n) {
    const r = cb.run; r.hp = Math.max(0, r.hp - n);
    if (!cb.half && has(r, 'herbtea') && r.hp > 0 && r.hp <= r.maxHp / 2) { cb.half = true; r.hp = Math.min(r.maxHp, r.hp + 12) }
    if (r.hp <= 0) cb.lost = true;
  }
  function loseHpE(cb, e, n) { e.hp = Math.max(0, e.hp - n); if (e.hp <= 0) killed(cb, e) }
  function killed(cb, e) { if (e.dead) return; e.dead = 1; e.blk = 0; cb.run.kills++ }
  function calcP2E(cb, e, base, sm) { let d = base + (cb.pl.st.str || 0) * (sm == null ? 1 : sm); if (cb.pl.st.weak) d = Math.floor(d * .75); if (e.st.vuln) d = Math.floor(d * 1.5); return Math.max(0, d) }
  function dmgE(cb, e, base, sm, raw) {
    if (!e || e.hp <= 0) return 0;
    let d = raw ? base : calcP2E(cb, e, base, sm);
    const ab = Math.min(e.blk, d); e.blk -= ab; d -= ab;
    e.hp = Math.max(0, e.hp - d);
    if (!raw && e.st.thorn) hurtP(cb, e.st.thorn);
    if (e.hp <= 0) killed(cb, e);
    return d;
  }
  function calcE2P(cb, e, base) { let d = base + (e.st.str || 0); if (e.st.weak) d = Math.floor(d * .75); if (cb.pl.st.vuln) d = Math.floor(d * 1.5); return Math.max(0, d) }
  function dmgP(cb, e, base) {
    let d = calcE2P(cb, e, base);
    const ab = Math.min(cb.pl.blk, d); cb.pl.blk -= ab; d -= ab;
    hurtP(cb, d);
    if (cb.pl.st.thorn && e.hp > 0) dmgE(cb, e, cb.pl.st.thorn, 0, true);
  }
  function canPlay(cb, i) {
    const k = cb.hand[i]; if (!k || cb.won || cb.lost) return false;
    const d = C[k.id]; if (d.t === 'junk') return false;
    if (cost(k.id, k.up) > cb.en) return false;
    if (d.need && cb.pearl < d.need) return false;
    return true;
  }
  function play(cb, i, ti) {
    if (!canPlay(cb, i)) return false;
    const k = cb.hand[i], d = C[k.id];
    let t = null;
    if (needsTarget(k.id, k.up)) { t = cb.es[ti]; if (!t || t.hp <= 0) t = alive(cb)[0]; if (!t) return false }
    cb.en -= cost(k.id, k.up); cb.hand.splice(i, 1); cb.played++;
    let ex = false;
    for (const o of ops(k.id, k.up)) {
      const [op, a, b, c] = o;
      if (op === 'd') { for (let x = 0; x < (b || 1); x++) dmgE(cb, t, a, c) }
      else if (op === 'da') { for (let x = 0; x < (b || 1); x++) for (const e of alive(cb)) dmgE(cb, e, a) }
      else if (op === 'b') cb.pl.blk += a + (cb.pl.st.dex || 0);
      else if (op === 'dr') draw(cb, a);
      else if (op === 'e') cb.en += a;
      else if (op === 'ap') applyE(cb, t, a, b);
      else if (op === 'aa') for (const e of alive(cb)) applyE(cb, e, a, b);
      else if (op === 'me') addSt(cb.pl, a, b);
      else if (op === 'hp') cb.run.hp = Math.min(cb.run.maxHp, cb.run.hp + a);
      else if (op === 'lose') hurtP(cb, a);
      else if (op === 'pe') cb.pearl += a;
      else if (op === 'sp') cb.pearl = Math.max(0, cb.pearl - a);
      else if (op === 'x') ex = true;
      else if (op === 'fn') FN[a][1](cb, t, b || 0);
    }
    if (d.t === 'pow') { /* 能力：這場不再回來 */ }
    else if (ex) exhaust(cb, k); else cb.disc.push(k);
    if (has(cb.run, 'stamp') && cb.played % 10 === 0) cb.en += 1;
    checkEnd(cb);
    return true;
  }
  function decay(o) { for (const k in DEBUFF) if (k !== 'burn' && o.st[k]) addSt(o, k, -1) }
  function endTurn(cb) {
    if (cb.won || cb.lost) return;
    const r = cb.run, P = cb.pl;
    if (P.st.p_burnTick) for (const e of alive(cb)) applyE(cb, e, 'burn', P.st.p_burnTick);
    if (P.st.p_pearlBlk) P.blk += cb.pearl * P.st.p_pearlBlk;
    if (has(r, 'towel') && P.blk === 0) P.blk = 6;
    for (const k of cb.hand) { if (k.id === 'j_slag') hurtP(cb, 1); cb.disc.push(k) }
    cb.hand = [];
    decay(P);
    if (P.st.burn) { hurtP(cb, P.st.burn); addSt(P, 'burn', -1) }
    if (checkEnd(cb)) return;
    // 敵人回合
    for (const e of cb.es) {
      if (e.hp <= 0) continue;
      e.blk = 0;
      if (e.st.burn) { loseHpE(cb, e, e.st.burn); addSt(e, 'burn', -1); if (e.hp <= 0) continue }
      act(cb, e);
      if (cb.lost) break;
    }
    for (const e of alive(cb)) { decay(e); if (e.st.ritual) addSt(e, 'str', e.st.ritual) }
    if (checkEnd(cb)) return;
    for (const e of alive(cb)) pickIntent(cb, e);
    startTurn(cb);
  }
  function act(cb, e) {
    const m = E[e.id].mv[e.mi];
    if (m.b) e.blk += m.b;
    if (m.me) addSt(e, m.me[0], m.me[1]);
    if (m.ally) for (const o of alive(cb)) addSt(o, m.ally[0], m.ally[1]);
    if (m.d) for (let x = 0; x < (m.x || 1) && !cb.lost && e.hp > 0; x++) dmgP(cb, e, m.d);
    if (m.pl) addSt(cb.pl, m.pl[0], m.pl[1]);
    if (m.add) for (let x = 0; x < m.add[1]; x++) cb.disc.push(mk(m.add[0]));
    e.t++;
  }
  function pickIntent(cb, e) {
    const d = E[e.id], r = cb.run, ai = d.ai;
    let i;
    if (ai && ai.first != null && e.t === 0) i = ai.first;
    else if (ai && ai.cycle) { const off = ai.first != null ? 1 : 0; i = ai.cycle[(e.t - off) % ai.cycle.length] }
    else { // 隨機，同招不連三次
      const h = e.hist; do { i = Math.floor(rnd(r) * d.mv.length) } while (d.mv.length > 1 && h.length >= 2 && h[h.length - 1] === i && h[h.length - 2] === i);
    }
    e.mi = i; e.hist.push(i); if (e.hist.length > 3) e.hist.shift();
  }
  function intent(cb, e) { // 給畫面：{d 單段實際傷害, x, b, buf, dbf, add}
    const m = E[e.id].mv[e.mi]; if (!m) return null;
    return { n: m.n, d: m.d ? calcE2P(cb, e, m.d) : 0, x: m.x || 1, b: m.b || 0, buf: !!(m.me || m.ally), dbf: !!m.pl, add: m.add ? m.add[1] : 0 };
  }
  function checkEnd(cb) {
    if (cb.lost) return true;
    if (!cb.won && alive(cb).length === 0) { cb.won = true; winFight(cb) }
    return cb.won;
  }
  function winFight(cb) {
    const r = cb.run, kind = cb.kind;
    if (has(r, 'oilpot')) r.hp = Math.min(r.maxHp, r.hp + 6);
    r.cleared++;
    if (kind === 'E') r.elites++;
    if (kind === 'B') r.bosses++;
    let gold = kind === 'B' ? ri(r, 95, 105) : kind === 'E' ? ri(r, 28, 38) : ri(r, 11, 19);
    gold = Math.round(gold * (1 + (r.act - 1) * .25) * (has(r, 'cat') ? 1.5 : 1)) + (cb.bonus || 0);
    r.room = { t: kind, gold, cards: cardChoice(r, kind), relic: kind === 'E' ? rollRelic(r) : null, taken: {} };
    if (kind === 'B' && r.act === 3) { r.won = true; r.over = true; r.scene = 'over'; r.room = null; r.cb = null; return }
    r.scene = 'reward';
  }
  function cardChoice(r, kind) {
    const out = [];
    while (out.length < 3) {
      const rar = kind === 'B' ? 'r' : wpick(r, kind === 'E' ? { c: 50, u: 38, r: 12 } : { c: 60, u: 34, r: 6 });
      const id = pick(r, pool(r.ch, rar)); if (!out.includes(id)) out.push(id);
    }
    return out.map(id => ({ id, up: r.act >= 2 && rnd(r) < (r.act - 1) * .15 ? 1 : 0 }));
  }
  function lostCheck(r) { if (r.cb && r.cb.lost) { r.over = true; r.scene = 'over'; return true } return false }

  /* ---------- 獎勵 ---------- */
  function takeGold(r) { const R0 = r.room; if (!R0 || R0.taken.g || !R0.gold) return; r.gold += R0.gold; R0.taken.g = 1 }
  function takeCard(r, i) { const R0 = r.room; if (!R0 || R0.taken.c || !R0.cards[i]) return; const c = R0.cards[i]; r.deck.push(mk(c.id, c.up)); R0.taken.c = 1 }
  function takeRelic(r) { const R0 = r.room; if (!R0 || R0.taken.r || !R0.relic) return; gainRelic(r, R0.relic); R0.taken.r = 1 }
  function leaveRoom(r) {
    if (r.scene === 'reward' && r.room && r.room.t === 'B') { // 魔王後：選魔王遺物
      const a = shuffle(r, Object.keys(R).filter(k => R[k].boss && !has(r, k))).slice(0, 3);
      r.scene = 'bossrelic'; r.room = { t: 'BR', opts: a }; r.cb = null; return;
    }
    if (r.scene === 'bossrelic') { nextAct(r); return }
    if (r.scene !== 'combat') { if (r.room && (r.room.t === 'R' || r.room.t === '$' || r.room.t === '?' || r.room.t === 'T')) r.cleared++ }
    r.scene = 'map'; r.room = null; r.cb = null;
  }
  function pickBossRelic(r, i) { if (r.scene !== 'bossrelic') return; const id = r.room.opts[i]; if (id) gainRelic(r, id); nextAct(r) }
  function nextAct(r) {
    r.act++; r.row = -1; r.col = -1; r.actFights = 0; r.map = genMap(r);
    r.hp = Math.min(r.maxHp, r.hp + Math.ceil((r.maxHp - r.hp) * .75));
    r.scene = 'map'; r.room = null; r.cb = null;
  }

  /* ---------- 休息 ---------- */
  const restHeal = r => has(r, 'cart') ? 0 : Math.round(r.maxHp * .3) + (has(r, 'redbean') ? 12 : 0);
  function rest(r) { if (r.scene !== 'rest' || r.room.done) return; r.hp = Math.min(r.maxHp, r.hp + restHeal(r)); r.room.done = 'rest' }
  function upgrade(r, u) { const k = r.deck.find(k => k.u === u); if (!k || k.up || C[k.id].t === 'junk') return false; k.up = 1; return true }
  function restUpgrade(r, u) { if (r.scene !== 'rest' || r.room.done) return false; if (!upgrade(r, u)) return false; r.room.done = 'up'; return true }
  function removeCard(r, u) { const i = r.deck.findIndex(k => k.u === u); if (i < 0) return false; r.deck.splice(i, 1); return true }

  /* ---------- 商店 ---------- */
  const priceK = r => has(r, 'sign') ? 1.5 : 1;
  function shopRoom(r) {
    const cards = [], seen = {};
    const rars = ['c', 'c', 'u', 'u', 'r'];
    for (const rar of rars) { let id; do { id = pick(r, pool(r.ch, rar)) } while (seen[id]); seen[id] = 1; const base = { c: 50, u: 75, r: 150 }[rar]; cards.push({ id, up: 0, p: Math.round((base + ri(r, -5, 10)) * priceK(r)) }) }
    const rel = []; const ra = Object.keys(R).filter(k => !R[k].boss && !R[k].st && !has(r, k)); shuffle(r, ra);
    for (const id of ra.slice(0, 2)) rel.push({ id, p: Math.round(ri(r, 140, 190) * priceK(r)) });
    return { t: '$', cards, rel, rm: Math.round((75 + 25 * r.removes) * priceK(r)), rmDone: false };
  }
  function buyCard(r, i) { const s = r.room, c = s && s.cards[i]; if (!c || c.sold || r.gold < c.p) return false; r.gold -= c.p; c.sold = 1; r.deck.push(mk(c.id, c.up)); return true }
  function buyRelic(r, i) { const s = r.room, c = s && s.rel[i]; if (!c || c.sold || r.gold < c.p) return false; r.gold -= c.p; c.sold = 1; gainRelic(r, c.id); return true }
  function buyRemove(r, u) { const s = r.room; if (!s || s.rmDone || r.gold < s.rm) return false; if (!removeCard(r, u)) return false; r.gold -= s.rm; s.rmDone = true; r.removes++; return true }

  /* ---------- 事件 ---------- */
  // 每個選項：t 文字、ok(r) 可不可以選、go(r) → 結果文字（或 {pick:'remove'|'upgrade'} 要玩家挑牌）
  const EV = {
    fortune: { n: '路邊算命攤', e: '🔮', d: '阿伯推了推眼鏡：「少年仔，你牌組裡有一張帶衰的牌。」', ch: [
      { t: '付 35 銅板請他改運（移除一張牌）', ok: r => r.gold >= 35, go: r => { r.gold -= 35; return { pick: 'remove', msg: '阿伯點點頭。挑一張牌丟掉。' } } },
      { t: '不信這個，走人', go: () => '你轉身離開，背後傳來「會後悔喔～」' }] },
    taste: { n: '新攤試吃', e: '🥟', d: '一攤新開的煎餃在發試吃，香到不行。', ch: [
      { t: '狂吃（最大生命 +6，牌組加一張焦渣）', go: r => { r.maxHp += 6; r.hp += 6; r.deck.push(mk('j_slag')); return '吃太撐了，打了個焦味的嗝。' } },
      { t: '吃一顆就好（回 12 生命）', go: r => { r.hp = Math.min(r.maxHp, r.hp + 12); return '剛剛好，精神都回來了。' } }] },
    wallet: { n: '撿到錢包', e: '👛', d: '地上有個鼓鼓的錢包，四下無人。', ch: [
      { t: '收下（+80 銅板，牌組加一張焦渣）', go: r => { r.gold += 80; r.deck.push(mk('j_slag')); return '錢是拿到了，心裡怪怪的。' } },
      { t: '交給派出所（得到一個遺物）', go: r => { const id = rollRelic(r); if (id) { gainRelic(r, id); return `失主送你一個「${R[id].n}」當謝禮。` } r.gold += 30; return '失主塞了 30 銅板給你。' } }] },
    slot: { n: '夜市彈珠拉霸', e: '🎰', d: '「一次 20，中了翻四倍！」老闆吆喝著。', ch: [
      { t: '玩一次（20 銅板）', ok: r => r.gold >= 20, go: r => { r.gold -= 20; if (rnd(r) < .4) { r.gold += 80; return '叮叮叮！中了 80 銅板！' } return '差一格……錢飛了。' } },
      { t: '不賭', go: () => '你很有定力地走過去了。' }] },
    temple: { n: '小土地公廟', e: '⛩️', d: '香煙裊裊，你雙手合十。', ch: [
      { t: '求功力（升級一張牌）', go: r => ({ pick: 'upgrade', msg: '感覺手變巧了。挑一張升級。' }) },
      { t: '求平安（回 25% 生命）', go: r => { r.hp = Math.min(r.maxHp, r.hp + Math.round(r.maxHp * .25)); return '心定了下來。' } }] },
    master: { n: '老師傅指點', e: '👴', d: '隔壁攤的老師傅看你手忙腳亂，說要教你兩招，但很兇。', ch: [
      { t: '虛心受教（隨機升級 2 張，失去 8 生命）', ok: r => r.hp > 8, go: r => { const a = shuffle(r, r.deck.filter(k => !k.up && C[k.id].t !== 'junk')).slice(0, 2); a.forEach(k => k.up = 1); r.hp -= 8; return a.length ? `被罵到臭頭，但「${a.map(k => C[k.id].n).join('」「')}」變強了。` : '已經沒什麼好教的了。' } },
      { t: '婉拒', go: () => '老師傅哼了一聲。' }] },
    newdish: { n: '研發新菜', e: '📜', d: '你靈光一閃，想到一道新菜。', ch: [
      { t: '試做（得到一張稀有牌，最大生命 -5）', ok: r => r.maxHp > 10, go: r => { const id = pick(r, pool(r.ch, 'r')); r.deck.push(mk(id)); r.maxHp -= 5; r.hp = Math.min(r.hp, r.maxHp); return `學會了「${C[id].n}」，累到瘦了一圈。` } },
      { t: '算了，照舊', go: () => '安全第一。' }] },
    stray: { n: '巷口野狗', e: '🐕', d: '一隻野狗叼著一袋銅板，對你低吼。', ch: [
      { t: '搶過來（戰鬥，贏了 +50 銅板）', go: r => ({ fight: ['dog'], msg: '' }) },
      { t: '繞路（失去 5 生命）', go: r => { r.hp = Math.max(1, r.hp - 5); return '繞路時跌了一跤。' } }] },
    cleanup: { n: '收攤大掃除', e: '🧹', d: '隔壁攤收攤，送你一堆用不到的東西。', ch: [
      { t: '整理牌組（移除一張牌）', go: r => ({ pick: 'remove', msg: '挑一張不要的牌。' }) },
      { t: '拿幾個銅板（+35）', go: r => { r.gold += 35; return '收下了 35 銅板。' } }] },
  };
  function rollEvent(r) { const k = Object.keys(EV); return pick(r, k) }
  function eventChoose(r, i) {
    const R0 = r.room; if (r.scene !== 'event' || R0.done) return null;
    const c = EV[R0.ev].ch[i]; if (!c || (c.ok && !c.ok(r))) return null;
    const res = c.go(r);
    if (res && res.fight) { R0.done = '…'; startFight(r, 'F', res.fight); if (r.cb) r.cb.bonus = 50; return res }
    if (res && res.pick) { R0.done = res.msg; R0.pick = res.pick; return res }
    R0.done = res; return res;
  }
  function eventPick(r, u) { const R0 = r.room; if (!R0 || !R0.pick) return false; const ok = R0.pick === 'remove' ? removeCard(r, u) : upgrade(r, u); if (ok) R0.pick = null; return ok }

  /* ---------- 分數 ---------- */
  function score(r) { return r.cleared * 10 + r.kills * 3 + r.elites * 25 + r.bosses * 100 + (r.won ? 300 + r.hp : 0) }

  const api = { C, R, E, ENC, CH, ST, NODE, EV, ROWS, rnd, seedOf, newRun, fixUid, genMap, choices, enter, floorNo, startFight, play, canPlay, endTurn, intent, alive, cost, desc, needsTarget, takeGold, takeCard, takeRelic, leaveRoom, pickBossRelic, rest, restHeal, restUpgrade, buyCard, buyRelic, buyRemove, eventChoose, eventPick, score, lostCheck, attach, maxEn, pool, calcP2E, has };
  if (typeof module !== 'undefined') module.exports = api; else root.CT = api;
})(this);
