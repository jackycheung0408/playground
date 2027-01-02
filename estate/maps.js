/* 寶島地產王：地圖。所有地圖共用同一套格子順序、路段大小和地價（平衡不變），只換地名、路段名、路線形狀。
 * E.use(id) 就地改寫 E.TILES／E.GROUP／E.POS／E.PLOT。地名 2027-01-02 逐一在該區中文維基條目查到過（老街、燈塔等加上區名）。
 * 路段格數依序是 6,4,5,5,4,5,4,5,4,4,4,5,6；路線是方向＋步數，順時針一圈剛好 100 格；人少時 E.use(id, 60／80) 自動縮小。 */
(function (E) {
  'use strict';
  const MAPS = {
    tw: { n: '全台灣' },
    taipei: { n: '台北', path: 'R8 D6 R10 D12 L4 D14 L10 U8 L4 U24', g: [
      '信義:台北101,象山,松山菸廠,國父紀念館,吳興街,四四南村', '松山:饒河街,小巨蛋,民生社區,慈祐宮', '內湖:碧湖,大湖公園,西湖,白石湖,碧山巖', '南港:南港展覽館,中央研究院,軟體園區:南港軟體園區,舊庄,胡適', '文山:木柵,景美,貓空,指南宮',
      '萬華:西門町,龍山寺,剝皮寮,華西街,青年公園', '大同:大稻埕,迪化街,寧夏夜市,大龍峒', '中山:大直,圓山,晴光市場,美麗華,行天宮', '陽明山:竹子湖,擎天崗,冷水坑,小油坑', '北投:新北投,關渡,石牌,地熱谷',
      '士林:天母,士林夜市,故宮,芝山岩', '大安:永康街,大安森林公園,師大,公館,臨江街', '中正:中正紀念堂,總統府,台北車站,華山,南門市場,寶藏巖'] },
    newtaipei: { n: '新北', path: 'R4 D8 R6 U4 R6 D10 R3 D8 L5 D5 L7 U3 L7 U24', g: [
      '板橋:新板,府中,林家花園,江子翠,湳雅夜市,慈惠宮', '三重:三和夜市,碧華,先嗇宮,菜寮', '淡水:淡水老街,漁人碼頭,紅毛城,小白宮,紅樹林', '汐止:金龍湖,大尖山,樟樹灣,拱北殿,社后', '瑞芳:九份,猴硐,水湳洞,金瓜石',
      '鶯歌:鶯歌老街,陶瓷博物館,鶯歌火車站,鶯歌石,碧龍宮', '三峽:三峽老街,祖師廟,北大特區,滿月圓', '新店:碧潭,大坪林,烏來,灣潭,安坑', '土城:承天禪寺,頂埔,桐花公園,永寧', '中和:南勢角,圓通寺,烘爐地,華新街',
      '八里:八里左岸,十三行,渡船頭,挖子尾', '永和:樂華夜市,頂溪,中正橋,福和橋,秀朗', '新莊:新莊廟街,副都心,輔仁大學,慈祐宮,丹鳳,迴龍'] },
    taoyuan: { n: '桃園', path: 'R10 D4 R6 D6 R4 D20 L8 U6 L6 U6 L6 U18', g: [
      '桃園:藝文特區,虎頭山,景福宮,忠烈祠,展演中心,朝陽森林公園', '蘆竹:南崁,竹圍,坑子,五福宮', '大園:桃園機場,桃園高鐵:高鐵,許厝港,竹圍漁港,橫山', '觀音:蓮花園,白沙岬燈塔,甘泉寺,草漯,大潭', '新屋:永安漁港,綠色隧道,范姜祖堂,石滬',
      '楊梅:富岡,埔心,幼獅,伯公岡,道東堂', '平鎮:新勢公園,南勢,宋屋,山仔頂', '龍潭:龍潭大池,石門,六福村,小人國,三坑', '復興:角板山,拉拉山,小烏來,羅浮', '大溪:大溪老街,慈湖,李騰芳古宅,大溪橋',
      '八德:大湳,霄裡,埤塘公園:埤塘生態公園,三元宮', '中壢:青埔,中原,龍岡,仁海宮,大江', '龜山:林口長庚,迴龍,壽山巖,虎頭山公園:虎頭山,樂善寺,華亞園區:華亞科技園區'] },
    taichung: { n: '台中', path: 'R6 U3 R10 D3 R10 D13 L6 D5 L10 D3 L10 U21', g: [
      '西屯:七期,逢甲,歌劇院,秋紅谷,東海大學,水湳', '豐原:廟東夜市,慈濟宮,葫蘆墩,公老坪', '后里:后里馬場,麗寶樂園,泰安,月眉,毘盧禪寺', '和平:谷關,梨山,武陵農場,福壽山農場,八仙山', '北屯:大坑,舊社,新社,四張犁',
      '霧峰:霧峰林家,光復新村,亞洲大學,省議會,阿罩霧', '南屯:彩虹眷村,萬和宮,南屯老街,望高寮', '西區:勤美,審計新村,美術館,模範街,草悟道', '中區:宮原眼科,中華路夜市,第二市場,台中車站', '北區:中友百貨,科博館,中國醫藥大學,台中孔廟:孔廟',
      '沙鹿:靜宜大學,弘光,玉皇殿,鹿寮', '清水:高美濕地,眷村文化園區,鰲峰山,紫雲巖,牛罵頭', '大甲:鎮瀾宮,鐵砧山,匠師的故鄉,劍井,文昌祠,蔣公路'] },
    tainan: { n: '台南', path: 'R12 D5 R10 D9 L4 D8 L10 D6 L8 U28', g: [
      '中西:赤崁樓,台南孔廟:孔廟,海安路,國華街,林百貨,祀典武廟', '永康:大灣,鹽行,網寮,蔦松', '新化:新化老街,虎頭埤,新化林場:林場,武德殿,大目降', '善化:善化糖廠:糖廠,南科,慶安宮,啤酒廠,牛墟', '白河:關子嶺,水火同源,白河蓮花:蓮花,大仙寺',
      '麻豆:麻豆代天府:代天府,總爺,麻豆文旦:文旦,水堀頭,護濟宮', '佳里:金唐殿,蕭壠,震興宮,北頭洋', '東區:成功大學,文化中心,巴克禮公園,南紡,後甲', '北區:花園夜市,開元寺,小北,大觀音亭', '安南:四草,鹿耳門,台江,台史博:台灣歷史博物館',
      '七股:七股鹽山:鹽山,七股潟湖:潟湖,黑面琵鷺,台灣鹽博物館', '南區:黃金海岸,水交社,喜樹,灣裡,鯤鯓', '安平:安平古堡,安平樹屋:樹屋,億載金城,安平老街:老街,德記洋行,漁光島'] },
    kaohsiung: { n: '高雄', path: 'R18 D6 L4 D8 L4 D8 L2 D10 L6 U8 L2 U24', g: [
      '左營:蓮池潭,巨蛋,高鐵左營:高鐵,瑞豐夜市,春秋閣,舊城', '楠梓:高雄大學,援中港,後勁,右昌', '美濃:黃蝶翠谷,菸樓,東門樓,美濃粄條:粄條,敬字亭', '旗山:旗山老街:老街,旗山糖廠:糖廠,香蕉,旗山車站,武德殿', '鳳山:鳳儀書院,鳳山龍山寺:龍山寺,曹公廟,東便門',
      '三民:後驛,三鳳宮,寶珠溝,科工館:科學工藝博物館,灣仔內', '前鎮:夢時代,前鎮漁港:漁港,草衙,亞洲新灣區', '苓雅:衛武營,三多商圈,85大樓,文化中心,自強夜市', '新興:六合夜市,新堀江,美麗島,玉竹商圈', '前金:中央公園,城市光廊,萬興宮,愛河',
      '旗津:旗津老街:老街,旗津燈塔:燈塔,風車公園,旗津砲台:砲台', '鼓山:西子灣,哈瑪星,壽山,英國領事館:打狗英國領事館,內惟', '鹽埕:駁二,堀江,大溝頂,新樂街,鹽埕埔,歷史博物館'] }
  };
  // 地名寫成「顯示名:維基上查到的字」時只取顯示名
  for (const id in MAPS) if (MAPS[id].g) MAPS[id].g = MAPS[id].g.map(s => { const i = s.indexOf(':'); return [s.slice(0, i), s.slice(i + 1).split(',').map(x => x.split(':')[0])] });

  const KEYS = Object.keys(E.GROUP), LAND = KEYS.map(k => E.TILES.flatMap((t, i) => t[2] === k ? [i] : []));
  MAPS.tw.g = KEYS.map((k, j) => [E.GROUP[k][0], LAND[j].map(i => E.TILES[i][1])]);
  MAPS.tw.path = E.PATH;
  const dirs = p => p.replace(/([RDLU])(\d+) ?/g, (m, d, n) => d.repeat(+n));

  // 路線座標，和每塊地旁邊放房子的位置（朝外；撞到路或別塊地就換旁邊的空格）
  function geometry(path, centroid) {
    const pos = []; let x = 2, y = 0; for (const c of path) { pos.push([x, y]); x += c === 'R' ? 1 : c === 'L' ? -1 : 0; y += c === 'D' ? 1 : c === 'U' ? -1 : 0 }
    const cx = pos.reduce((a, p) => a + p[0], 0) / pos.length, cy = pos.reduce((a, p) => a + p[1], 0) / pos.length, used = new Set(pos.map(String));
    const plot = pos.map((p, i) => {
      if (E.TILES[i][0] !== 'land') return null;
      const a = pos[(i + pos.length - 1) % pos.length], b = pos[(i + 1) % pos.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; let n = [dy / l, -dx / l];
      if (centroid && Math.hypot(p[0] + n[0] - cx, p[1] + n[1] - cy) < Math.hypot(p[0] - cx, p[1] - cy)) n = [-n[0], -n[1]];
      const [u, v] = n.map(Math.round), q = [[u, v], [u, 0], [0, v], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].filter(([a, b]) => a || b).map(([a, b]) => [p[0] + a, p[1] + b]).find(c => !used.has(String(c)));
      used.add(String(q)); return q;
    });
    return { pos, plot };
  }

  // ── 小地圖：按比例拿掉一些格子（每段至少留 2 塊地），路線跟著縮短 ──
  const FULL = E.TILES.map(t => t.slice());
  const SPECIAL = { 60: { news: 3, fate: 4, game: 2, bank: 2, shop: 2, build: 2, temple: 2, point: 2, jail: 1, clinic: 1 }, 80: { news: 5, fate: 6, game: 3, bank: 3, shop: 3, build: 2, temple: 3, point: 2, jail: 2, clinic: 2 } };
  const spread = (list, n) => Array.from({ length: n }, (_, i) => list[Math.floor((i + .5) * list.length / n)]);
  function keep(size) {
    if (size >= 100) return FULL.map((t, i) => i);
    const plan = SPECIAL[size], out = new Set([0]); let left = size - 1;
    for (const k in plan) { spread(FULL.flatMap((t, i) => t[0] === k ? [i] : []), plan[k]).forEach(i => out.add(i)); left -= plan[k] }
    const want = LAND.map(l => l.length * left / 61), num = want.map(w => Math.max(2, Math.floor(w)));
    while (num.reduce((a, b) => a + b) < left) { let j = 0; num.forEach((n, i) => { if (want[i] - n > want[j] - num[j]) j = i }); num[j]++ }
    LAND.forEach((l, j) => spread(l, num[j]).forEach(i => out.add(i)));
    return [...out].sort((a, b) => a - b);
  }
  const walk = p => { let x = 0, y = 0; return [...p].map(c => { const at = [x, y]; x += c === 'R' ? 1 : c === 'L' ? -1 : 0; y += c === 'D' ? 1 : c === 'U' ? -1 : 0; return at }) };
  // 路不能重疊，也不要貼在一起（看起來會像岔路）
  const touches = p => { const at = walk(p), m = new Map(); at.forEach((c, i) => m.set(String(c), i)); if (m.size < p.length) return Infinity; let n = 0; at.forEach(([x, y], i) => { for (const q of [[x + 1, y], [x, y + 1]]) { const j = m.get(String(q)); if (j != null) { const d = Math.abs(i - j); if (d > 2 && d < p.length - 2) n++ } } }); return n };
  function shrink(path, size) {
    const runs = path.match(/(.)\1*/g).map(r => [r[0], r.length]), str = () => runs.map(([d, n]) => d.repeat(n)).join('');
    let turn = 0;
    while (str().length > size) {
      let best = null;
      for (const [a, b] of turn++ % 2 ? [['R', 'L'], ['D', 'U']] : [['D', 'U'], ['R', 'L']]) {
        const A = runs.filter(r => r[0] === a && r[1] > 2), B = runs.filter(r => r[0] === b && r[1] > 2);
        for (const x of A) for (const y of B) { x[1]--; y[1]--; const t = touches(str()), score = [t, -Math.min(x[1], y[1])]; x[1]++; y[1]++; if (t < Infinity && (!best || score[0] < best.score[0] || score[0] === best.score[0] && score[1] < best.score[1])) best = { x, y, score } }
        if (best) break;
      }
      if (!best) throw new Error('路線縮不下去：' + size); best.x[1]--; best.y[1]--;
    }
    return str();
  }
  const cache = {};
  E.use = (id, size = 100) => {
    const M = MAPS[id]; if (!M) throw new Error('沒有這張地圖：' + id);
    if (E.map === id && E.TILES.length === size) return M;
    const full = FULL.map(t => t.slice()); KEYS.forEach((k, j) => LAND[j].forEach((i, n) => { full[i][1] = M.g[j][1][n] }));
    KEYS.forEach((k, j) => { E.GROUP[k][0] = M.g[j][0] });
    E.TILES.splice(0, E.TILES.length, ...keep(size).map(i => full[i])); E.N = E.TILES.length;
    const c = cache[id + size] || (cache[id + size] = (() => { const path = size < 100 ? shrink(dirs(M.path), size) : dirs(M.path); return { path } })());
    E.PATH = c.path; const geo = geometry(E.PATH, id === 'tw');
    E.POS.splice(0, E.POS.length, ...geo.pos); E.PLOT = geo.plot; E.map = id; return M;
  };
  E.MAPS = MAPS; E.use('tw');
})(globalThis.ES);
