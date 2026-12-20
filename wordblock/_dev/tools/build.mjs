// 讀 _dev/words2.txt（二字詞）／_dev/idioms.txt（四字成語）→ wordblock/words.js
// 用法：node wordblock/_dev/tools/build.mjs
// 規則：只留 2／4 個漢字、去重、BAN 黑名單；成語要「前兩字、後兩字」正讀反讀都不是二字詞（不然發成語半組時一落地就自己消掉）。
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const D = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const BAN = new Set(('緒論 廷尉 泣訴 胞兄 旦角 膀胱 睛朗 睛光 拭目 妹婿 衫褲 己方 漠然 腸胃 醋意 汁液 恨意 息怒 伍長 巢穴 朵朵 朵兒 霧氣 幣值 眠床 闆娘 置物 位元 間諜 擇日 術語 則已 鼠標 ' +
  '序曲 采風 燥熱 霜雪 炭火 然而 然後 李子 皂角 菌類 鍊子 芽菜 兆頭 爺們 哥們 廳長 漿糊 堂兄 灣區 量杯 量表 量力 是非 是否 由來 由於 於是 況且 務必 務實 ' +
  '試目以待 盈盈一水 湯池鐵城 醋海生波 散沙一盤 弓如滿月 畫地自限 勁頭十足 足足有餘 蛇影杯弓 禁止通行').split(' '));
const load = (fn, n) => { const out = []; for (const w of fs.readFileSync(path.join(D, fn), 'utf8').split(/\s+/)) if (w.length === n && !BAN.has(w) && /^[一-鿿]+$/.test(w) && !out.includes(w)) out.push(w); return out };
const w2b = load('words2.txt', 2), set2 = new Set(w2b);
const isW = (a, b) => set2.has(a + b) || set2.has(b + a);
const w4all = load('idioms.txt', 4);
const w4 = w4all.filter(w => !isW(w[0], w[1]) && !isW(w[2], w[3]));
// 擴充詞（words2x.txt）：撞到成語半組的剔除，成語優先
const half = new Set(); for (const w of w4) { half.add(w.slice(0, 2)); half.add(w.slice(2)); half.add(w[1] + w[0]); half.add(w[3] + w[2]) }
const w2 = w2b.concat(load('words2x.txt', 2).filter(w => !set2.has(w) && !half.has(w)));
const js = '// 由 _dev/tools/build.mjs 產生，別手改。W2：二字詞，W4：四字成語（半組不是二字詞的才收）\n' +
  'var WB_DICT={W2:"' + w2.join(' ') + '",W4:"' + w4.join(' ') + '"};\nif(typeof module!="undefined")module.exports=WB_DICT;\n';
fs.writeFileSync(path.join(path.dirname(D), 'words.js'), js);
console.log('二字詞', w2.length, '成語', w4.length, '（成語原有', w4all.length, '）');
