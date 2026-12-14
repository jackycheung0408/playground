# 讀 words2.txt / idioms.txt → ../words.js（去重、只留 2 字或 4 字、算首尾無聲調拼音）
# 用法：python3 wordchain/_dev/tools/build.py（需要 pypinyin）
import os, json, re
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
rows = []
for w in words:
    py = [p[0] for p in pinyin(w, style=Style.NORMAL, heteronym=False)]
    rows.append([w, py[0], py[-1]])
js = '// 由 _dev/tools/build.py 產生，別手改。[詞, 首字拼音, 尾字拼音]（無聲調）\nvar WC_WORDS=' + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ';\nif(typeof module!="undefined")module.exports=WC_WORDS;\n'
open(os.path.join(os.path.dirname(D), 'words.js'), 'w', encoding='utf8').write(js)
print('二字詞', len(w2), '成語', len(w4), '共', len(words))
