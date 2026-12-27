# 產生 ../../data.js（康熙筆劃）。
# 用法：下載 https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip 與 https://www.unicode.org/license.txt
# 解壓到一個空資料夾，再跑 python3 -I xingming/_dev/tools/build-strokes.py <那個資料夾>
import json, os, sys
src = sys.argv[1]
d = {}
ver = ''
for f in ['Unihan_IRGSources.txt', 'Unihan_Variants.txt']:
    for l in open(os.path.join(src, f), encoding='utf-8'):
        if l.startswith('# Unicode Version'): ver = l.split()[-1]
        if not l.startswith('U+'): continue
        c, k, v = l.rstrip('\n').split('\t')
        d.setdefault(int(c[2:], 16), {})[k] = v
# 康熙部首序號 → 部首原形筆劃（氵=水4、艹=艸6、辶=辵7、右阝=邑7、左阝=阜8…）
R = [(6,1),(29,2),(60,3),(94,4),(117,5),(146,6),(166,7),(175,8),(186,9),(194,10),(200,11),(204,12),(208,13),(210,14),(211,15),(213,16),(214,17)]
# Unihan 的部首外筆劃照現代字形算，下列字康熙字典（舊字形）多一劃
FIX = {'戴': 18, '翼': 18}
def strokes(cp):
    v = d.get(cp, {}).get('kRSUnicode')
    if chr(cp) in FIX: return FIX[chr(cp)]
    if not v: return 0
    r, res = v.split()[0].split('.')
    n = int(r.rstrip("'"))
    return next(s for m, s in R if n <= m) + int(res)
def block(a, b): return ''.join(chr(33 + max(0, strokes(i))) for i in range(a, b + 1))
simp = '刘叶'  # 這兩個字形古代另有用法，Unihan 列自己為繁體，實際多半是簡體
for cp, x in sorted(d.items()):
    t = x.get('kTraditionalVariant')
    if t and 0x3400 <= cp <= 0x9FFF and cp not in [int(u[2:], 16) for u in t.split()]: simp += chr(cp)
lic = open(os.path.join(src, 'license.txt'), encoding='utf-8').read().strip()
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data.js')
with open(out, 'w', encoding='utf-8') as f:
    f.write(f'/* 康熙筆劃表：由 _dev/tools/build-strokes.py 從 Unicode Unihan {ver} 產生，不要手改。\n * 原始資料依 Unicode License V3 授權：\n\n{lic}\n */\n')
    f.write('window.XM_DATA=' + json.dumps({'ver': ver, 'a': block(0x3400, 0x4DBF), 'u': block(0x4E00, 0x9FFF), 'simp': simp}, ensure_ascii=False, separators=(',', ':')) + ';\n')
