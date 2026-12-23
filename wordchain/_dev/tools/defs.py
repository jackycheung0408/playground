# 教育部《國語辭典簡編本》→ wordchain/defs.js（只收接龍常見詞庫裡有的詞）。CC BY-ND 3.0 TW：釋義一字不改、不刪節。
# 來源：https://language.moe.gov.tw/001/Upload/Files/site_content/M0001/respub/dict_concised_download.html（原始檔不進 repo）
# 用法：python3 wordchain/_dev/tools/defs.py <dict_concised_2014_版本.xlsx>（需要 openpyxl）。換版本要一起改 moe-license.txt 開頭的版本編號。
import json, os, re, sys, site
sys.path.append(site.getusersitepackages())
import openpyxl
G = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ver = re.search(r'(2014_\d{8})', sys.argv[1]).group(1)
words = {r[0] for r in json.loads(re.search(r'WC_WORDS=(\[.*\]);', open(G + '/words.js', encoding='utf8').read()).group(1))}
it = openpyxl.load_workbook(sys.argv[1], read_only=True).worksheets[0].iter_rows(values_only=True)
h = next(it); iw, idf = h.index('字詞名'), h.index('釋義')
out = {}
for r in it:
    if r[iw] in words and r[idf]:
        t = r[idf].replace('_x000D_', '').strip()   # _x000D_ 是 Excel 的換行編碼，不是內容
        if t not in out.setdefault(r[iw], []): out[r[iw]].append(t)
js = '// 由 _dev/tools/defs.py 產生，別手改。釋義：中華民國教育部（Ministry of Education, R.O.C.）《國語辭典簡編本》（版本編號：' + ver + '）http://dict.concised.moe.edu.tw/ ，CC BY-ND 3.0 TW，使用說明見 moe-license.txt\n'
js += 'var WC_DEFS=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\nif(typeof module!="undefined")module.exports=WC_DEFS;\n'
open(G + '/defs.js', 'w', encoding='utf8').write(js); print(ver, len(out), '/', len(words))
