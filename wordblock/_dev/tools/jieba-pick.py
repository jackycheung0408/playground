# jieba dict.txt.big（MIT，Copyright (c) 2013 Sun Junyi，https://github.com/fxsjy/jieba）→ 三、四字詞擴充 words3x.txt／words4x.txt
# 用法（macOS，簡繁判斷用系統內建轉換）：python3 -I wordblock/_dev/tools/jieba-pick.py <dict.txt.big 路徑>，再跑 build.mjs。原始檔 8MB 不進 repo。
import os, re, subprocess, sys, tempfile
DEV = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rows = []
for l in open(sys.argv[1], encoding='utf-8'):
    x = l.split()
    if len(x) < 3 or len(x[0]) not in (3, 4) or not re.fullmatch('[一-鿿]+', x[0]): continue
    try: x[0].encode('big5')          # 先擋掉大部分簡體字
    except UnicodeEncodeError: continue
    rows.append((x[0], int(x[1]), x[2]))
JS = "ObjC.import('Foundation');function run(a){const s=$.NSString.stringWithContentsOfFileEncodingError(a[0],4,null);s.stringByApplyingTransformReverse('Simplified-Traditional',false).writeToFileAtomicallyEncodingError(a[1],true,4,null)}"
with tempfile.TemporaryDirectory() as t:
    a, b = t + '/a', t + '/b'
    open(a, 'w', encoding='utf-8').write('\n'.join(r[0] for r in rows))
    subprocess.run(['osascript', '-l', 'JavaScript', '-e', JS, a, b], check=True)
    trad = open(b, encoding='utf-8').read().split('\n')
assert len(trad) == len(rows)
D = {r[0] for r in rows}
OK = set('沉余杰征范舍游周占采挂制')     # 繁體本來就這樣寫、系統卻會轉掉的字
def is_trad(p, q): return p == q or (q not in D and all(c == d or c in OK for c, d in zip(p, q)))
# 詞性：人名、地名、機構、數量詞不收；成語（i）門檻最低
LO3 = dict.fromkeys('n i l v vn nz a z t b d s'.split(), 10)
LO4 = {'i': 3, 'l': 10, 'n': 20, **dict.fromkeys('v vn nz a z t b d s'.split(), 10)}
# 不收：政治、情色、犯罪字眼，還有簡體漏網字
BAN = re.compile('令狐|韋小寶|郭靖|黃蓉|段譽|楊過|張無忌|慕容|歐陽|共[產青黨軍]|國共|[黨奸姦妓淫娼屌屄]|法輪|[台臺藏疆]獨|毛主|江主|鄧小|毛澤|社會主義|共和元|陰[莖道戶]|性交|性愛|性病|強暴|支那|自殺|[复涂俱里后]$|^[复]|暗地里|糊里糊涂')
KEEP = {'公里', '華里', '英里', '海里', '千里', '萬里', '皇后', '王后', '太后'}
def good(w): return not BAN.search(w) or (w[-2:] in KEEP and not re.search('[黨奸姦妓淫]', w))
# 被標成人名／地名、其實是常用詞的，手挑在 jieba-extra.txt
EXTRA = open(os.path.join(DEV, 'tools/jieba-extra.txt'), encoding='utf-8').read().split()
hand = lambda f: set(open(os.path.join(DEV, f), encoding='utf-8').read().split())
for n, lo, own, out in ((3, LO3, 'words3.txt', 'words3x.txt'), (4, LO4, 'idioms.txt', 'words4x.txt')):
    w = {r[0] for r, q in zip(rows, trad) if len(r[0]) == n and r[1] >= lo.get(r[2], 10**9) and is_trad(r[0], q) and good(r[0])}
    w = sorted((w | {x for x in EXTRA if len(x) == n}) - hand(own))
    open(os.path.join(DEV, out), 'w', encoding='utf-8').write('\n'.join(' '.join(w[i:i + 20]) for i in range(0, len(w), 20)) + '\n')
    print(n, len(w))
