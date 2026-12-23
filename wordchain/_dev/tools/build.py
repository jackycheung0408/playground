# 讀 words2.txt / idioms.txt → ../words.js（去重、只留 2 字或 4 字、算首尾無聲調拼音）
# 每個詞另配最多 6 個「錯別字」假詞（同音字換掉一個字，且不是真詞）給選擇題用。
# 用法：python3 wordchain/_dev/tools/build.py <jieba dict.txt.big 路徑>（需要 pypinyin；路徑必填，用來確認假詞不是真詞）
import os, json, re, sys, random, subprocess
from pypinyin import pinyin, Style
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BAN = set('緒論 廷尉 泣訴 胞兄 旦角 膀胱 睛朗 睛光 拭目 妹婿 衫褲 己方 漠然 腸胃 醋意 汁液 恨意 息怒 伍長 巢穴 朵朵 朵兒 霧氣 幣值 眠床 闆娘 置物 位元 間諜 擇日 術語 則已 鼠標 款式 式樣 序曲 宿命 采風 燥熱 衡量 霜雪 炭火 途中 然而 然後 限時 試目以待 盈盈一水 湯池鐵城 醋海生波 散沙一盤 橋歸橋 弓如滿月 畫地自限 勁頭十足 足足有餘 筆走龍蛇 蛇影杯弓 禁止通行 牆頭草 注意力 李子 胸口 舌頭 腿部 頸部 蕉葉 皂角 菌類 鍊子 呆板 芽菜 兆頭 魚頭 爺們 哥們 廳長 鐘錶 糊塗 漿糊 腐爛 腐敗 堂兄 灣區 瓜果 量杯 量表 量力 是非 是否 由來 由於 於是 況且 務必 務實 枝葉 竹報平安'.split())
def load(fn, n):
    out = []
    for w in open(os.path.join(D, fn), encoding='utf8').read().split():
        if len(w) == n and w not in BAN and re.fullmatch(r'[一-鿿]+', w) and w not in out:
            out.append(w)
    return out
w2 = load('words2.txt', 2); w4 = load('idioms.txt', 4)
words = w2 + w4
KNOWN = {l.split(' ')[0] for l in open(sys.argv[1], encoding='utf8')} | set(words)
WB = os.path.join(D, '../../wordblock/_dev')
for f in os.listdir(WB):
    if f.endswith('.txt'): KNOWN |= set(open(os.path.join(WB, f), encoding='utf8').read().split())
# 兩個字都有人寫的，不能當錯字
VAR = [set(x) for x in '台臺 裡里裏 佈布 份分 周週 占佔 才纔 群羣 峰峯 煙菸 游遊 采採彩 制製 復複覆 幸倖 升昇 姊姐 妝粧 闆板 志誌 注註 贊讚 念唸 沖衝 鬥斗 後后 乾干 余餘 計紀記 訂定 像象相 作做坐 帳賬 度渡 啟起 連聯 部步 只祇隻 托託 欲慾 姜薑 雇僱 杯盃 床牀 秘祕 跡蹟 嘗嚐 舍捨 扎紮 背揹 他她它牠 哪那 的得地 和合 名明 其齊奇 做作 迴回 划劃 杆桿 仿彷 併並 線綫 鍾鐘 毀燬 裝妝 辭詞 梁樑 岳嶽 傢家 傑杰 效傚 詳祥 致緻 癡痴 雕鵰 須需 必畢 證証 佔占 奸姦 鍊煉練 弔吊 蹤踪 諮咨 溼濕 臟髒 沈沉 藉借 身生 型形 交教 義意 心新 利力 事是 至致'.split()]
def variant(a, b): return any(a in v and b in v for v in VAR)
freq = {}
for w in words:
    for c in w: freq[c] = freq.get(c, 0) + 1
for w in open(os.path.join(WB, 'words2x.txt'), encoding='utf8').read().split():
    for c in w: freq[c] = freq.get(c, 0) + 1
tone = {c: pinyin(c, style=Style.TONE3, heteronym=False)[0][0] for c in freq}
homo = {}; loose = {}
for c in freq:
    if freq[c] >= 5: homo.setdefault(tone[c], []).append(c); loose.setdefault(tone[c].rstrip('1234'), []).append(c)
BADCH = set('屎尿屁姦淫奸屍屄幹操')
def fakes(w):
    rnd = random.Random(w); out = []; far = []
    py = [p[0] for p in pinyin(w, style=Style.TONE3, heteronym=False)]
    for i in range(1, len(w)):
        for c in loose.get(py[i].rstrip('1234'), []):
            f = w[:i] + c + w[i + 1:]
            if c == w[i] or c in BADCH or variant(c, w[i]) or f in KNOWN: continue
            (out if tone[c] == py[i] else far).append(f)
    rnd.shuffle(out); rnd.shuffle(far); return (out + far)[:6]  # 同音同調優先，不夠才用同音不同調
rows = []
for w in words:
    py = [p[0] for p in pinyin(w, style=Style.NORMAL, heteronym=False)]
    rows.append([w, py[0], py[-1], ' '.join(fakes(w))])
js = '// 由 _dev/tools/build.py 產生，別手改。[詞, 首字拼音, 尾字拼音, 錯別字假詞]（無聲調）\nvar WC_WORDS=' + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ';\nif(typeof module!="undefined")module.exports=WC_WORDS;\n'
open(os.path.join(os.path.dirname(D), 'words.js'), 'w', encoding='utf8').write(js)
print('沒有假詞的', sum(not r[3] for r in rows))
print('二字詞', len(w2), '成語', len(w4), '共', len(words))
