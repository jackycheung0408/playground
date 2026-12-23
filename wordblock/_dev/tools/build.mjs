// 讀 _dev/words2.txt＋words2c.txt＋words2x.txt（二字）、words3.txt（三字）、idioms.txt（四字）＋words3x.txt／words4x.txt（jieba 擴充，只認不發）→ wordblock/words.js
// 用法：node wordblock/_dev/tools/build.mjs。原則：是詞就收，不剔除（發成語時避開「半組就是詞」由 core.js 的 DEAL4 處理）。
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const D = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const load = (n, ...fns) => [...new Set(fns.flatMap(f => fs.readFileSync(path.join(D, f), 'utf8').split(/\s+/)).filter(w => w.length === n && /^[一-鿿]+$/.test(w)))];
const w2 = load(2, 'words2.txt', 'words2c.txt', 'words2x.txt'), w3 = load(3, 'words3.txt'), w4 = load(4, 'idioms.txt'), x3 = load(3, 'words3x.txt').filter(w => !w3.includes(w)), x4 = load(4, 'words4x.txt').filter(w => !w4.includes(w));
const js = '// 由 _dev/tools/build.mjs 產生，別手改。W2／W3／W4：二、三、四字詞；X3／X4：擴充詞（jieba，MIT，Copyright (c) 2013 Sun Junyi）\n' +
  'var WB_DICT={W2:"' + w2.join(' ') + '",W3:"' + w3.join(' ') + '",W4:"' + w4.join(' ') + '",X3:"' + x3.join(' ') + '",X4:"' + x4.join(' ') + '"};\nif(typeof module!="undefined")module.exports=WB_DICT;\n';
fs.writeFileSync(path.join(path.dirname(D), 'words.js'), js);
console.log('二字', w2.length, '三字', w3.length, '四字', w4.length, '擴充', x3.length, x4.length);
