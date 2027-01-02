/* 寶島地產王：3D 地圖與角色（three.js），畫在主畫布底下；介面、文字仍由 app.js 畫在上面。
 * 載入失敗或手機不支援 WebGL 時 window.ES3D 不存在，app.js 照舊畫 2D。素材：Kenney（CC0），授權檔在 3d/chars、3d/city。
 * 也包含「我的角色」更衣間：用累積玩過的天數（localStorage es.days）解鎖角色和裝飾。 */
import * as THREE from 'three';
import { GLTFLoader } from './3d/lib/loaders/GLTFLoader.js';
import { clone } from './3d/lib/utils/SkeletonUtils.js';
import { mergeGeometries } from './3d/lib/utils/BufferGeometryUtils.js';
import { KINDS, landmark } from './landmarks.js?v=2';

const CELL = { start: '#f8b060', bank: '#8fd0a0', fate: '#c8b0f0', news: '#a0c8f0', shop: '#f8b0c0', point: '#f8d878', temple: '#f0a098', jail: '#a8b4e0', clinic: '#f8a8a0', build: '#d8c098', game: '#f8c070' };
const COL = ['#e8402c', '#2c74e8', '#28a848', '#e8a818', '#8a4ac8', '#e85a9a', '#12a0a8', '#7a5230'], OFF = [[-.2, -.14], [.2, -.14], [-.2, .18], [.2, .18]];
const CPU = [null, 'male-b', 'female-c', 'male-e', 'female-e', 'male-d', 'male-f', 'female-a'];
// [代號, 名稱, 需要玩過幾天]
const CHARS = [['worker', '工地阿弟', 0], ['female-f', '長髮妹', 0], ['male-a', '眼鏡哥', 20], ['female-b', '丸子頭', 50], ['male-f', '平頭弟', 90], ['female-a', '馬尾姊', 140], ['male-c', '波麗士', 200], ['female-d', '上班族', 280], ['male-d', '西裝老董', 380], ['female-e', '白袍醫師', 500]];
const DECO = [['none', '不戴', 0], ['bow', '蝴蝶結', 10], ['bamboo', '斗笠', 35], ['party', '派對帽', 70], ['shades', '墨鏡', 120], ['chef', '廚師帽', 180], ['halo', '天使光環', 300], ['crown', '金皇冠', 450]];

const ls = { get: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch (e) { } } };
const days = () => +ls.get('es.days') || 0;
const pick = (list, key, i) => { const v = ls.get(key), f = list.find(x => x[0] === v); return f && f[2] <= days() ? v : list[i][0] };
const look = () => ({ c: pick(CHARS, 'es.char', 0), d: pick(DECO, 'es.deco', 0) });

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, flatShading: true, ...o });
const mesh = (geo, c, x, y, z, p, o) => { const m = new THREE.Mesh(geo, mat(c, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m };
const box = (w, h, d, c, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z, p);
const hash = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q) };

const loader = new GLTFLoader(), cache = {};
const load = u => cache[u] || (cache[u] = loader.loadAsync(new URL('./3d/' + u, import.meta.url).href));

// ── 裝飾：掛在頭上（座標用頭部模型自己的包圍盒） ──
function decorate(root, id) {
  if (id === 'none') return;
  const head = root.getObjectByName('head'), hm = root.getObjectByName('head-mesh'); if (!head || !hm) return;
  // 頭的網格是蒙皮的（頂點在整隻模型的座標），要扣掉頭骨位置才是掛上去的相對座標
  root.updateMatrixWorld(true); const at = root.worldToLocal(head.getWorldPosition(new THREE.Vector3()));
  hm.geometry.computeBoundingBox(); const bb = hm.geometry.boundingBox.clone().translate(at.clone().negate()), w = bb.max.x - bb.min.x, top = bb.max.y, cz = (bb.max.z + bb.min.z) / 2, g = new THREE.Group(); head.add(g);
  const b = bb, eye = b.min.y + (top - b.min.y) * .42;
  // 眼睛高度的臉皮表面（帽簷會讓包圍盒比臉凸很多，用射線量）
  const ray = new THREE.Raycaster(root.localToWorld(at.clone().add(new THREE.Vector3(w * .18, eye, 2))), new THREE.Vector3(0, 0, -1).transformDirection(root.matrixWorld)), hit = ray.intersectObject(hm)[0];
  const front = hit ? root.worldToLocal(hit.point.clone()).z - at.z : b.max.z * .75;
  const u = w / 2;
  if (id === 'bow') { for (const s of [-1, 1]) { const c = mesh(new THREE.ConeGeometry(u * .28, u * .55, 4), '#ff4f86', s * u * .3 + u * .35, top + u * .08, front * .5, g); c.rotation.z = s * Math.PI / 2 } mesh(new THREE.SphereGeometry(u * .13, 8, 6), '#ffd23a', u * .35, top + u * .08, front * .5, g) }
  if (id === 'bamboo') { mesh(new THREE.ConeGeometry(u * 1.75, u * .8, 18), '#e0b060', 0, top + u * .15, cz, g); mesh(new THREE.TorusGeometry(u * 1.1, u * .05, 6, 24), '#c83a2a', 0, top - u * .02, cz, g).rotation.x = Math.PI / 2 }
  if (id === 'party') { mesh(new THREE.ConeGeometry(u * .6, u * 1.4, 16), '#7a4ac8', 0, top + u * .6, cz, g); mesh(new THREE.SphereGeometry(u * .2, 10, 8), '#ffd23a', 0, top + u * 1.35, cz, g) }
  if (id === 'shades') { const y = eye; for (const s of [-1, 1]) box(u * .58, u * .34, u * .12, '#14141c', s * u * .38, y, front + u * .04, g); box(u * .24, u * .08, u * .1, '#14141c', 0, y + u * .08, front + u * .04, g) }
  if (id === 'chef') { mesh(new THREE.CylinderGeometry(u * .7, u * .65, u * .7, 14), '#ffffff', 0, top + u * .25, cz, g); for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(u * .42, 10, 8), '#ffffff', Math.cos(i * 1.257) * u * .45, top + u * .75, cz + Math.sin(i * 1.257) * u * .45, g) }
  if (id === 'halo') mesh(new THREE.TorusGeometry(u * .75, u * .11, 8, 28), '#ffe45a', 0, top + u * .75, cz, g, { emissive: '#b08a00' }).rotation.x = Math.PI / 2;
  if (id === 'crown') { mesh(new THREE.CylinderGeometry(u * .72, u * .66, u * .35, 10, 1, true), '#ffc927', 0, top + u * .1, cz, g, { side: THREE.DoubleSide, metalness: .3 }); for (let i = 0; i < 5; i++) { const a = i * 1.257; mesh(new THREE.ConeGeometry(u * .2, u * .45, 4), '#ffc927', Math.sin(a) * u * .68, top + u * .48, cz + Math.cos(a) * u * .68, g, { metalness: .3 }); mesh(new THREE.SphereGeometry(u * .09, 8, 6), '#e8302c', Math.sin(a) * u * .7, top + u * .1, cz + Math.cos(a) * u * .7, g) } }
}
async function figure(name, deco) {
  const gl = await load(`chars/character-${name}.glb`), g = clone(gl.scene), b = new THREE.Box3().setFromObject(gl.scene);
  g.scale.setScalar(1.12 / b.getSize(new THREE.Vector3()).y); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false } }); decorate(g, deco);
  const mx = new THREE.AnimationMixer(g), act = {}; for (const c of ['idle', 'walk', 'emote-yes', 'emote-no']) act[c] = mx.clipAction(THREE.AnimationClip.findByName(gl.animations, c));
  const o = { g, mx, act, clip: '', emo: 0, play(c) { if (o.clip === c) return; act[c].reset().fadeIn(.12).play(); if (o.clip) act[o.clip].fadeOut(.12); o.clip = c } }; o.play('idle'); return o;
}

// ── 主場景 ──
function create() {
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  const cv = R.domElement; cv.id = 'gl'; cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none'; document.body.prepend(cv);
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .5, 90); sc.fog = new THREE.Fog('#bfe3f5', 20, 45); sc.background = new THREE.Color('#bfe3f5');
  sc.add(new THREE.HemisphereLight('#ffffff', '#8a9a70', 1.6)); const sun = new THREE.DirectionalLight('#fff1d6', 2.1); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); sc.add(sun, sun.target);
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  let world = null, mapId = null, stepMesh, pads = [], padMesh, signs = [], houses, blockG, sig = '', E = null, HOUSE = null, TREES = null, rect = '';
  const inst = (geo, material, list, shadow) => { const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length)); m.count = list.length; list.forEach(([x, y, z, k = 1, ry = 0, c], i) => { dummy.position.set(x, y, z); dummy.scale.setScalar(k); dummy.rotation.set(0, ry, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (c) m.setColorAt(i, color.set(c)) }); m.receiveShadow = true; m.castShadow = shadow; m.frustumCulled = false; world.add(m); return m };
  async function proto(url, want) { const g = (await load(url)).scene; g.updateMatrixWorld(true); const parts = []; g.traverse(o => { if (o.isMesh) parts.push([o.geometry.clone().applyMatrix4(o.matrixWorld), o.material]) }); const b = new THREE.Box3(); parts.forEach(([ge]) => { ge.computeBoundingBox(); b.union(ge.boundingBox) }); const s = b.getSize(new THREE.Vector3()), k = want / Math.max(s.x, s.z); parts.forEach(([ge]) => { ge.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); ge.scale(k, k, k) }); return parts }
  const STYLE = { start: ['起點', '#f08a30'], bank: ['銀行', '#3f9a5a'], fate: ['命運', '#9a74d8'], news: ['新聞', '#4f94dc'], shop: ['道具', '#e8607c'], point: ['點數', '#e0a020'], temple: ['土地廟', '#c8483a'], jail: ['派出所', '#3a4a7a'], clinic: ['醫院', '#e0402c'], build: ['建設', '#a87850'], game: ['套圈', '#d0508a'] };
  const faces = {}, disc = new THREE.CircleGeometry(.42, 24).rotateX(-Math.PI / 2).rotateY(Math.PI / 4);
  const face = ([t, c]) => faces[t] || (faces[t] = (() => { const v = document.createElement('canvas'); v.width = v.height = 128; const g = v.getContext('2d'); g.fillStyle = c; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#fff8f0'; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.fill(); g.fillStyle = c; g.font = `900 ${t.length > 2 ? 30 : 40}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 64, 67); const x = new THREE.CanvasTexture(v); x.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: x, transparent: true }) })());

  function tower(x, z) { const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(.95); world.add(t); box(1.15, .5, 1.15, '#e0cfae', 0, .25, 0, t); for (let i = 0; i < 8; i++) { mesh(new THREE.CylinderGeometry(.47, .34, .42, 4), '#6fc4b4', 0, .72 + i * .45, 0, t).rotation.y = Math.PI / 4; mesh(new THREE.CylinderGeometry(.5, .5, .05, 4), '#e4fff6', 0, .93 + i * .45, 0, t).rotation.y = Math.PI / 4 } box(.3, .45, .3, '#a6dccd', 0, 4.42, 0, t); mesh(new THREE.CylinderGeometry(.03, .06, .8, 8), '#b9c9d6', 0, 5, 0, t) }
  // 派出所（藍屋頂、鐵窗、警示燈）和醫院（白色、紅十字）
  function facility(kind, x, z) {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = Math.PI / 4; world.add(t);
    if (kind === 'jail') { box(1.3, .8, .95, '#c8ccd8', 0, .4, 0, t); box(1.42, .14, 1.07, '#34508a', 0, .87, 0, t); box(.62, .42, .04, '#26303e', 0, .42, .49, t); for (let i = -2; i <= 2; i++) box(.045, .44, .05, '#e8ecf4', i * .12, .42, .52, t); box(.16, .14, .16, '#e0402c', -.18, 1.01, 0, t); box(.16, .14, .16, '#2f8fe8', .18, 1.01, 0, t) }
    else { box(1.3, .95, .95, '#f8fbff', 0, .475, 0, t); box(1.38, .1, 1.03, '#b8d8e8', 0, 1, 0, t); box(.16, .5, .04, '#e0302c', 0, .6, .49, t); box(.5, .16, .04, '#e0302c', 0, .6, .49, t); box(.4, .26, .04, '#4a90c0', 0, .14, .49, t); box(.14, .04, .42, '#e0302c', 0, 1.07, 0, t); box(.42, .04, .14, '#e0302c', 0, 1.07, 0, t) }
  }
  function temple(x, z) { const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(.9); world.add(t); box(1.6, .18, 1.25, '#d9c7a8', 0, .09, 0, t); box(1.15, .75, .8, '#d8503c', 0, .55, -.1, t); for (const px of [-.6, -.25, .25, .6]) mesh(new THREE.CylinderGeometry(.055, .055, .75, 8), '#f7c65a', px, .55, .44, t);
    const roof = (w, y, d) => { const s = new THREE.Shape(); s.moveTo(-w, .42); s.quadraticCurveTo(-w * .5, .2, 0, .22); s.quadraticCurveTo(w * .5, .2, w, .42); s.lineTo(w * .86, -.02); s.quadraticCurveTo(0, .08, -w * .86, -.02); s.closePath(); mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), '#ef8f3c', 0, y, -d / 2 - .05, t) }; roof(1.05, .92, 1.1); box(.6, .34, .45, '#d8503c', 0, 1.35, -.05, t); roof(.68, 1.5, .7) }

  function build(es, island) {
    E = es; mapId = E.map; sig = '';
    if (world) { world.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.isMesh && o.userData.own !== false && o.geometry !== disc && !o.isInstancedMesh) o.geometry.dispose() }); sc.remove(world) }
    world = new THREE.Group(); sc.add(world);
    const POS = E.POS, PLOT = E.PLOT, key = (x, y) => x + ',' + y, road = new Set(POS.map(p => key(...p))), plots = new Set(PLOT.filter(Boolean).map(p => key(...p))), land = new Set(island.map(p => key(...p)));
    const inland = mapId === 'taipei', ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), mat(inland ? '#5a9a48' : '#3a9ad8')); ground.position.y = -.42; ground.receiveShadow = true; world.add(ground);
    inst(new THREE.BoxGeometry(1, .5, 1), mat('#ffffff'), island.map(([x, y]) => [x, -.25, y, 1, 0, (x + y) & 1 ? '#93cf58' : '#9bd662']), false);
    // 一條連續的馬路（米色路肩＋土色路面），跟旁邊的地分開
    const mids = POS.map((p, i) => { const q = POS[(i + 1) % POS.length]; return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1 ? [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] : null }).filter(Boolean), way = POS.concat(mids);
    inst(new THREE.BoxGeometry(.92, .05, .92), mat('#f4e4ba'), way.map(([x, y]) => [x, .025, y]), false);
    // 一步一格：深色框＋淺色面，有主人的地格子塗主人的顏色
    inst(new THREE.BoxGeometry(.9, .06, .9), mat('#7a5a3a'), POS.map(([x, y]) => [x, .035, y]), false);
    stepMesh = inst(new THREE.BoxGeometry(.78, .07, .78), mat('#ffffff'), POS.map(([x, y], i) => [x, .04, y, 1, 0, CELL[E.TILES[i][0]] || '#fff3d4']), false);
    // 河：挑一排沒有地、馬路只會直直穿過的橫排，路過河的地方是橋
    const ys0 = POS.map(p => p[1]), ymin = Math.min(...ys0), ymax = Math.max(...ys0), mid = (ymin + ymax) / 2;
    const rows = []; for (let r = ymin + 2; r <= ymax - 2; r++) if (!PLOT.some(p => p && p[1] === r) && !POS.some((p, i) => p[1] === r && POS[(i + 1) % POS.length][1] === r)) rows.push(r);
    const river = rows.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0];
    if (river != null) {
      const cells = island.filter(c => c[1] === river), xs = cells.map(c => c[0]);
      inst(new THREE.BoxGeometry(1, .04, 1.06), mat('#2f9ad0', { roughness: .25 }), cells.filter(c => !road.has(key(...c))).map(([x, y]) => [x, .005, y]), false);
      const rocks = []; for (let x = Math.min(...xs) - .4; x <= Math.max(...xs) + .4; x += .36) for (const d of [-.58, .58]) if (!road.has(key(Math.round(x), river))) rocks.push([x, .06, river + d + (hash(x, d) - .5) * .1, .6 + hash(d, x) * .8, x * 7, '#cfc8b8']);
      inst(new THREE.DodecahedronGeometry(.12), mat('#ffffff'), rocks, true);
      const bridge = cells.filter(c => road.has(key(...c)));
      inst(new THREE.BoxGeometry(.9, .12, 1.3), mat('#c89a68'), bridge.map(([x, y]) => [x, .02, y]), true);
      inst(new THREE.BoxGeometry(.09, .1, 1.35), mat('#e0482f'), bridge.flatMap(([x, y]) => [[x - .46, .3, y], [x + .46, .3, y]]), true);
      inst(new THREE.BoxGeometry(.11, .34, .11), mat('#c83a26'), bridge.flatMap(([x, y]) => [-.46, .46].flatMap(a => [-.55, 0, .55].map(b => [x + a, .17, y + b]))), true);
    }
    const wet = c => c[1] === river;
    pads = POS.map((p, i) => i).filter(i => E.TILES[i][0] === 'land'); padMesh = inst(new THREE.BoxGeometry(.9, .08, .9), mat('#ffffff'), pads.map(i => [PLOT[i][0], .02, PLOT[i][1], 1, 0, '#e8dcb8']), false);
    POS.forEach(([x, y], i) => { const st = STYLE[E.TILES[i][0]]; if (!st) return; const m = new THREE.Mesh(disc, face(st)); m.position.set(x, .075, y); m.userData.own = false; world.add(m) });
    // 空地上的地標：離路兩格以上才放得下
    const marked = new Set(); const free = island.filter(([a, b]) => b !== river && !plots.has(key(a, b)) && POS.every(p => Math.max(Math.abs(p[0] - a), Math.abs(p[1] - b)) >= 2)), used = new Set();
    const spot = i => { const [x, y] = POS[i], score = ([a, b]) => Math.hypot(a - x, b - y) + (a + b - x - y) * .4; const c = free.filter(p => !used.has(key(...p))).sort((m, n) => score(m) - score(n))[0]; if (c && Math.hypot(c[0] - x, c[1] - y) < 7) { used.add(key(...c)); return c } };
    const t101 = E.TILES.findIndex(t => /101/.test(t[1])), tx = t101 >= 0 ? t101 : E.TILES.findIndex(t => t[1] === '信義'); if (tx >= 0) { const c = spot(tx); if (c) tower(...c) }
    POS.forEach((p, i) => { const k = E.TILES[i][0]; if (k === 'jail' || k === 'clinic') { const c = spot(i); if (c) facility(k, ...c) } });
    POS.forEach((p, i) => { if (E.TILES[i][0] === 'temple') { const c = spot(i); if (c) temple(...c) } });
    // 在地地標：照地名配造型，全部併成「一種顏色一個網格」，手機才畫得動
    const marks = new THREE.Group(); let n = 0;
    for (const kind of KINDS) E.TILES.forEach((t, i) => { if (t[0] !== 'land' || i === tx || n >= 34 || !kind[1].test(t[1]) || marked.has(i)) return; if (marks.userData[kind[0]] >= 4) return; const c = spot(i); if (!c) return; marked.add(i); marks.userData[kind[0]] = (marks.userData[kind[0]] || 0) + 1; n++; const g = landmark(kind[0]); g.position.set(c[0], 0, c[1]); g.scale.setScalar(1.25); marks.add(g) });
    bake(marks);
    // 樹林和花：路和地以外的空地都長東西
    const trees = [[], []], flowers = []; for (const [x, y] of island) { if (y === river || road.has(key(x, y)) || plots.has(key(x, y)) || used.has(key(x, y))) continue; const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => road.has(key(x + i, y + j)));
      for (let n = 0; n < 2; n++) { const h = hash(x + n * 31, y - n * 17); if (h > (near ? .78 : .42)) { const big = !near && h > .72; trees[big ? 0 : 1].push([x + hash(y, x + n) * .6 - .3, 0, y + hash(x, y + n) * .6 - .3, (big ? .5 : .34) + hash(h, n) * .14, h * 6]) } }
      for (let n = 0; n < 3; n++) if (hash(x * 5 + n, y * 3) > .55) flowers.push([x + hash(x + n, y) - .5, .04, y + hash(y, x + n * 3) - .5, 1, 0, ['#ffffff', '#ffe04a', '#ff8ab0', '#ff7a4a'][(hash(n, x + y) * 4) | 0]]) }
    trees.forEach((list, i) => TREES[i].forEach(([ge, m]) => inst(ge, m, list, true).geometry.userData.keep = true));
    inst(new THREE.SphereGeometry(.05, 5, 4), mat('#ffffff'), flowers, false);
    // 空地插「出售」木牌
    signs = [inst(new THREE.BoxGeometry(.06, .4, .06), mat('#8a5a2a'), Array(pads.length).fill([0, -9, 0]), false), inst(new THREE.BoxGeometry(.44, .24, .05), mat('#fff0c8'), Array(pads.length).fill([0, -9, 0]), true), inst(new THREE.BoxGeometry(.3, .07, .06), mat('#d8382a'), Array(pads.length).fill([0, -9, 0]), false)];
    houses = HOUSE.map(parts => parts.map(([ge, m]) => { const h = inst(ge, m, Array(pads.length).fill([0, -9, 0]), true); h.count = 0; return h }));
    blockG = new THREE.Group(); world.add(blockG);
    for (let i = 0; i < 12; i++) { const b = new THREE.Group(); box(.62, .16, .1, '#ff8a1a', 0, .26, 0, b); for (const x of [-.18, .04, .26]) box(.08, .162, .102, '#ffffff', x - .04, .26, 0, b); for (const x of [-.26, .26]) box(.06, .3, .16, '#5a2a08', x, .15, 0, b); b.visible = false; blockG.add(b) }
  }
  function bake(group) {
    group.updateMatrixWorld(true); const by = {};
    group.traverse(o => { if (!o.isMesh) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.deleteAttribute('uv'); g.applyMatrix4(o.matrixWorld); (by[o.material.color.getHexString()] = by[o.material.color.getHexString()] || []).push(g) });
    for (const c in by) { const m = new THREE.Mesh(mergeGeometries(by[c]), mat('#' + c, { side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; world.add(m) }
  }
  function sync(s) {
    const now = s.tiles.map(t => t.o + ':' + t.lv).join() + '|' + (s.blocks || []).join(); if (now === sig) return; sig = now; const count = [0, 0, 0, 0, 0], PLOT = E.PLOT;
    pads.forEach((i, n) => { const t = s.tiles[i]; padMesh.setColorAt(n, color.set(t.o >= 0 ? COL[t.o] : '#e8dcb8')); stepMesh.setColorAt(i, color.set(t.o >= 0 ? COL[t.o] : '#fff3d4')); stepMesh.instanceColor.needsUpdate = true; if (!t.lv) return; const lv = t.lv - 1, [x, y] = PLOT[i]; dummy.position.set(x, .06, y); dummy.scale.setScalar(1 + lv * .07); dummy.rotation.set(0, Math.atan2(E.POS[i][0] - x, E.POS[i][1] - y), 0); dummy.updateMatrix(); houses[lv].forEach(m => m.setMatrixAt(count[lv], dummy.matrix)); count[lv]++ });
    let sn = 0; pads.forEach(i => { if (s.tiles[i].o >= 0) return; const [x, y] = PLOT[i]; signs.forEach((m, k) => { dummy.position.set(x, [.26, .5, .5][k], y); dummy.scale.setScalar(1); dummy.rotation.set(0, Math.PI / 4, 0); dummy.updateMatrix(); m.setMatrixAt(sn, dummy.matrix) }); sn++ }); signs.forEach(m => { m.count = sn; m.instanceMatrix.needsUpdate = true });
    houses.forEach((ms, lv) => ms.forEach(m => { m.count = count[lv]; m.instanceMatrix.needsUpdate = true })); padMesh.instanceColor.needsUpdate = true;
    blockG.children.forEach((b, n) => { const i = (s.blocks || [])[n]; b.visible = i != null; if (b.visible) { b.position.set(E.POS[i][0], .05, E.POS[i][1]); b.rotation.y = Math.PI / 4 } });
  }

  const seats = [];
  let cells = 0;   // 每個座位的角色
  function seat(i, name, deco) {
    const id = name + '/' + deco, st = seats[i] || (seats[i] = { id: '', fig: null });
    if (st.id !== id) { st.id = id; figure(name, deco).then(f => { if (st.id !== id) return; if (st.fig) sc.remove(st.fig.g, st.ring); f.ring = st.ring = st.ring || new THREE.Mesh(new THREE.RingGeometry(.28, .39, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: COL[i] })); st.fig = f; sc.add(f.g, st.ring) }).catch(() => { st.id = '' }) }
    return st;
  }

  // 附身的神明：一尊小小的跟在旁邊飄
  const GODC = { cai: ['#d8281c', '#ffd23a'], fu: ['#e8601c', '#fff0b0'], tu: ['#c89030', '#ffffff'], qiong: ['#7a7488', '#4a4458'], shuai: ['#5a6a8a', '#303848'] }, gods = [];
  function godFig(i, kind) {
    let g = gods[i]; if (g && g.userData.kind === kind) return g; if (g) sc.remove(g); g = gods[i] = null; if (!kind) return null;
    g = gods[i] = new THREE.Group(); g.userData.kind = kind; const [robe, trim] = GODC[kind] || GODC.tu, ball = (r, c, x, y, z) => mesh(new THREE.SphereGeometry(r, 12, 9), c, x, y, z, g);
    ball(.18, robe, 0, 0, 0); ball(.14, '#ffd8b8', 0, .22, 0); box(.3, .08, .14, '#1a1a1a', 0, .35, 0, g); for (const s of [-1, 1]) { ball(.055, trim, s * .2, .35, 0); ball(.022, '#1a1a1a', s * .05, .24, .13); ball(.06, robe, s * .18, .02, .05) } ball(.07, '#ffffff', 0, .15, .12); ball(.07, trim, 0, -.02, .18); sc.add(g); return g;
  }
  const target = new THREE.Vector3(), V = new THREE.Vector3(); let has = false, box2 = { x: 0, y: 0, w: 1, h: 1 }, last = 0;
  // 玩家卡上的頭像：用同一隻角色拍一張大頭照
  const faces2 = {}; let studio = null;
  function shoot(name, deco) {
    const id = name + '/' + deco; if (faces2[id] !== undefined) return faces2[id]; faces2[id] = null;
    figure(name, deco).then(f => { if (!studio) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(96, 96); const s2 = new THREE.Scene(); s2.add(new THREE.HemisphereLight('#ffffff', '#b0a090', 2.4)); const l = new THREE.DirectionalLight('#fff1d6', 1.6); l.position.set(-1, 2, 3); s2.add(l); studio = { r, s2, cam: new THREE.PerspectiveCamera(28, 1, .1, 10) } }
      const { r, s2, cam: c2 } = studio; f.g.rotation.y = .25; f.mx.update(.01); s2.add(f.g); c2.position.set(0, .9, 1.78); c2.lookAt(0, .82, 0); r.render(s2, c2); const out = document.createElement('canvas'); out.width = out.height = 96; out.getContext('2d').drawImage(r.domElement, 0, 0); s2.remove(f.g); faces2[id] = out }).catch(() => { delete faces2[id] });
    return null;
  }
  const api = {
    ready: false,
    portrait(i, me) { const k = look(); return shoot(me ? k.c : CPU[i] || 'female-f', me ? k.d : 'none') },
    // 手指拖的像素 → 鏡頭要移動的地圖距離
    drag(dx, dy) { const d = cam.position.distanceTo(target) || 15, ppu = box2.h / 2 / (Math.tan(14 * Math.PI / 180) * d), u = dx / ppu, v = dy / (ppu * .667); return [-(u + v) * Math.SQRT1_2, (u - v) * Math.SQRT1_2] },
    // o = { E, island, s, rect:{x,y,w,h}, focus:{x,y}, pl:[{x,y,alive,moving,dx,dy}], me }
    render(o) {
      if (o.E.map !== mapId || o.E.POS.length !== cells) { cells = o.E.POS.length; build(o.E, o.island); has = false }
      const r = o.rect, id = [r.x, r.y, r.w, r.h].join(); box2 = r;
      if (id !== rect) { rect = id; R.setSize(r.w, r.h); cv.style.left = r.x + 'px'; cv.style.top = r.y + 'px'; cam.aspect = r.w / r.h; cam.updateProjectionMatrix() }
      cv.style.display = '';
      const now = performance.now(), dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      sync(o.s);
      V.set(o.focus.x, 0, o.focus.y); if (!has || target.distanceTo(V) > 14) { target.copy(V); has = true } else target.lerp(V, 1 - Math.exp(-dt * 6));
      const d = Math.max(5.7 / (.5 * cam.aspect), 13.5); cam.position.set(target.x + d * .52, d * .66, target.z + d * .52); cam.lookAt(target.x, .2, target.z); sc.fog.near = d * 1.25; sc.fog.far = d * 2.4;
      sun.position.set(target.x - 3, 10, target.z + 6); sun.target.position.copy(target);
      const mine = look();
      seats.forEach((st, i) => { if (i >= o.pl.length && st.fig) { st.fig.g.visible = st.ring.visible = false; godFig(i, null) } });
      o.pl.forEach((p, i) => { const name = i === o.me ? mine.c : CPU[i] || 'female-f', st = seat(i, name, i === o.me ? mine.d : 'none'), f = st.fig; if (!f) return;
        f.g.visible = st.ring.visible = p.alive; const o2 = p.off || OFF[i % 4], x = p.x + o2[0], z = p.y + o2[1]; f.g.position.set(x, .06, z); st.ring.position.set(x, .075, z);
        if (f.emo > 0 && (f.emo -= dt) <= 0) f.play('idle');
        if (p.moving) { f.play('walk'); f.g.rotation.y = Math.atan2(p.dx, p.dy) } else if (f.clip === 'walk') { f.play('idle'); f.g.rotation.y = Math.PI / 4 } else if (!p.dx && !p.dy && f.g.rotation.y === 0) f.g.rotation.y = Math.PI / 4;
        f.mx.update(dt);
        const gf = godFig(i, p.alive ? p.god : null); if (gf) { gf.position.set(x - .42, .75 + Math.sin(now / 320 + i) * .07, z + .3); gf.rotation.y = Math.PI / 4 } });
      R.render(sc, cam);
    },
    hide() { cv.style.display = 'none' },
    clearGods() { gods.forEach(g => g && sc.remove(g)); gods.length = 0 },
    // 地圖座標 → 螢幕座標（CSS px）
    at(x, y, h = 0) { V.set(x, h, y).project(cam); return [box2.x + (V.x + 1) / 2 * box2.w, box2.y + (1 - V.y) / 2 * box2.h] },
    emote(i, clip) { const f = seats[i] && seats[i].fig; if (f) { f.emo = 1.4; f.play(clip) } }
  };
  Promise.all([Promise.all(['r', 'c', 'k', 'e', 'f'].map(n => proto(`city/building-type-${n}.glb`, 1.08))), Promise.all(['large', 'small'].map(n => proto(`city/tree-${n}.glb`, 1))), ...[look().c, ...CPU.slice(1, 4)].map(n => load(`chars/character-${n}.glb`))])
    .then(([h, t]) => { HOUSE = h; TREES = t; api.ready = true }).catch(e => console.warn('3D 載入失敗，改用 2D', e));
  cv.addEventListener('webglcontextlost', () => { api.ready = false; cv.style.display = 'none' });
  return api;
}

// ── 更衣間 ──
function wardrobe() {
  const modes = document.querySelector('#modes'); if (!modes) return;
  const open = document.createElement('button'); open.className = 'btn'; open.id = 'wardbtn'; open.textContent = '我的角色（解鎖裝扮）'; modes.append(open);
  const box_ = document.createElement('div'); box_.className = 'scr'; box_.id = 'ward'; box_.hidden = true; box_.style.zIndex = 5;
  box_.innerHTML = '<div class="in"><h2>我的角色</h2><p id="wDays"></p><canvas id="wCv" style="width:180px;height:200px;align-self:center"></canvas><p><b>角色</b></p><div id="wChar" class="wg"></div><p><b>頭上裝飾</b></p><div id="wDeco" class="wg"></div><button class="btn" id="w2d"></button><button class="btn main" id="wBack">好了</button></div>';
  const css = document.createElement('style'); css.textContent = '.wg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.wg button{min-height:52px;border:3px solid var(--ink);background:var(--paper);color:var(--ink);font-weight:700;font-size:14px;line-height:1.3;padding:4px}.wg button.on{background:var(--acc);font-weight:900}.wg button:disabled{opacity:.55;cursor:default}.wg small{display:block;font-size:11px}'; document.head.append(css); document.body.append(box_);
  const $ = q => box_.querySelector(q);
  let view = null;
  async function preview() {
    if (!view) { try { const R = new THREE.WebGLRenderer({ canvas: $('#wCv'), antialias: true, alpha: true }); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.setSize(180, 200, false); const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, .9, .1, 20); cam.position.set(0, 1.2, 3.7); cam.lookAt(0, .72, 0); sc.add(new THREE.HemisphereLight('#ffffff', '#9a9080', 2)); const l = new THREE.DirectionalLight('#fff1d6', 2); l.position.set(-2, 4, 3); sc.add(l); view = { R, sc, cam, f: null, n: 0 } } catch (e) { $('#wCv').hidden = true; return } }
    const n = ++view.n, k = look(), f = await figure(k.c, k.d); if (n !== view.n) return; if (view.f) view.sc.remove(view.f.g); view.f = f; view.sc.add(f.g);
    let t0 = performance.now(); const loop = now => { if (box_.hidden || n !== view.n) return; const dt = Math.min(.05, (now - t0) / 1000); t0 = now; f.mx.update(dt); f.g.rotation.y = Math.sin(now / 900) * .6; view.R.render(view.sc, view.cam); requestAnimationFrame(loop) }; requestAnimationFrame(loop);
  }
  function fill() {
    const d = days(), k = look(), next = [...CHARS, ...DECO].map(x => x[2]).filter(n => n > d).sort((a, b) => a - b)[0];
    $('#wDays').textContent = `累積玩了 ${d} 天` + (next ? `・再 ${next - d} 天解鎖下一樣` : '・全部解鎖了');
    for (const [el, list, key, cur] of [['#wChar', CHARS, 'es.char', k.c], ['#wDeco', DECO, 'es.deco', k.d]]) { const g = $(el); g.textContent = ''; for (const [id, name, need] of list) { const b = document.createElement('button'); b.textContent = name; b.disabled = need > d; b.classList.toggle('on', id === cur); if (need > d) { const s = document.createElement('small'); s.textContent = `玩 ${need} 天解鎖`; b.append(s) } b.onclick = () => { ls.set(key, id); fill() }; g.append(b) } }
    $('#w2d').textContent = ls.get('es.2d') ? '畫面：2D（手機卡的話用這個）' : '畫面：3D（卡的話點這裡換 2D）';
    preview();
  }
  open.onclick = () => { document.querySelector('#title').hidden = true; box_.hidden = false; fill() };
  $('#wBack').onclick = () => { box_.hidden = true; document.querySelector('#title').hidden = false };
  $('#w2d').onclick = () => { ls.set('es.2d', ls.get('es.2d') ? '' : '1'); location.reload() };
}

try { wardrobe() } catch (e) { console.warn(e) }
if (!ls.get('es.2d')) try { window.ES3D = create() } catch (e) { console.warn('不支援 WebGL，改用 2D', e) }
