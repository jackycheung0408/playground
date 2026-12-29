#!/usr/bin/env python3
"""把幾款同類遊戲併成一個點選頁：python3 _dev/tools/new_hub.py _dev/tools/specs/hub-<id>.json（先畫好封面 covers/<id>.webp）
spec：id name desc sub line code tag cat color chips kw games theme[底,字,強調,卡片] crop[左,上,右,下]（封面 360×360 裡當圖示的方塊）note date
會產生 <id>/，並改 games.json、pg-board.js 的 HUBS、首頁與 manifest 說明、pre-push、.claude/CLAUDE.md。子遊戲有載 pg-board.js 的返回連結會自動改，沒載的直接改頁面。"""
import glob, json, os, re, sys
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
S = json.load(open(sys.argv[1])); I, N, D = S['id'], S['name'], S['desc']; bg, ink, acc, card = S['theme']
rd = lambda f: open(f, encoding='utf8').read()
def wr(f, s): open(f, 'w', encoding='utf8').write(s)
def rep(f, *ab):
    s = rd(f)
    for a, b in ab: assert a in s, (f, a); s = s.replace(a, b, 1)
    wr(f, s)
raw = rd('games.json'); G = json.loads(raw); assert not any(g['id'] == I for g in G), '已經有這個代號'
ind = next(k for k in (1, 2) if json.dumps(G, ensure_ascii=False, indent=k).strip() == raw.strip())
subs = [next(g for g in G if g['id'] == k) for k in S['games']]
for g in subs:
    assert not g.get('in'), g['id']
    p = g['id'] + '/index.html'
    if 'pg-board.js' in rd(p): continue
    rep(p, ('href="../">← 回 Playground', f'href="../{I}/">← 回{N}'))   # 沒載 pg-board.js：直接改頁面和它的測試
    for t in glob.glob(g['id'] + '/_dev/*.mjs'): wr(t, rd(t).replace('← 回 Playground', '← 回' + N))
os.makedirs(I + '/_dev', exist_ok=True)
# 頁面：以棋館為樣板
h = rd('chess/index.html'); old = re.search(r'name="description" content="([^"]*)', h)[1]
h = h.replace(old, D).replace('想下哪一種棋？點一個就開始。', S['sub']).replace('棋館', N).replace('data-hub="chess"', f'data-hub="{I}"')
h = re.sub(r'--bg:#\w+;--ink:#\w+;--acc:#\w+;--card:#\w+', f'--bg:{bg};--ink:{ink};--acc:{acc};--card:{card}', h); h = re.sub(r'(theme-color" content=")[^"]*', r'\g<1>' + bg, h); assert '棋' not in h; wr(I + '/index.html', h)
wr(I + '/sw.js', re.sub(r'"chess-v\d+"', f'"{I}-v1"', rd('chess/sw.js')).replace('棋館', N))
m = json.loads(rd('chess/manifest.webmanifest')); m.update(name=N, short_name=N, description=D, background_color=bg, theme_color=bg); wr(I + '/manifest.webmanifest', json.dumps(m, ensure_ascii=False, indent=2) + '\n')
wr(I + '/_dev/test.mjs', rd('chess/_dev/test.mjs').replace('棋館', N).replace('chess', I).replace('list.length >= 5', f'list.length >= {len(subs)}'))
wr(I + '/_dev/CLAUDE.md', f"""# {N}（{I}）
網址 https://playgroundtw.com/{I}/ ；測試 `node {I}/_dev/test.mjs`

- {S['note']}合輯點選頁，點了直接進原本的遊戲；清單由 `../pg-hub.js` 從 `games.json` 的 `"in":"{I}"` 產生。
- 同類新遊戲一律併進來：標 `in`、名字加進這款的 `kw`、加進 `pg-board.js` 的 `HUBS`（返回連結會自動改成回{N}）。
- 各款資料夾、網址、紀錄、排行榜照舊；這頁沒有分數、不接排行榜。
""")
im = Image.open(f'covers/{I}.webp').convert('RGB'); a, b, c, d = S['crop']; k = im.crop((a, b, c, d)); w = (c - a) // 6
for n, z in (('icon-512', 512), ('icon-192', 192), ('apple-touch-icon', 180)): k.resize((z, z), Image.NEAREST if z == 512 else Image.LANCZOS).save(f'{I}/{n}.png', optimize=True)
q = max(0, min(a - w, 360 - (c - a) - 2 * w)), max(0, min(b - w, 360 - (d - b) - 2 * w)); im.crop((*q, q[0] + c - a + 2 * w, q[1] + d - b + 2 * w)).resize((512, 512), Image.NEAREST).save(f'{I}/icon-maskable.png', optimize=True)
# 登記
at = min(G.index(g) for g in subs)
for g in subs: g['in'] = I
G.insert(at, {'id': I, 'name': N, 'line': S['line'], 'code': S['code'], 'tag': S['tag'], 'cat': S['cat'], 'color': S['color'], 'href': I + '/', 'cta': 'PLAY', 'added': S['date'], 'desc': D, 'chips': S['chips'], 'kw': S['kw'] + ' ' + ' '.join(g['name'] for g in subs), 'image': f'covers/{I}.webp'})
wr('games.json', json.dumps(G, ensure_ascii=False, indent=ind) + '\n')
s = rd('pg-board.js'); i = s.index('const HUBS = {'); j = s.index(' };', i); wr('pg-board.js', s[:j] + f", {I}: ['{N}', '{' '.join(S['games'])}']" + s[j:])
for f in ('index.html', 'manifest.webmanifest'):
    s = rd(f)
    for g in subs: s = re.sub('、' + re.escape(g['name']) + r'(?=[、。"])', '', s)
    assert '、棋館' in s; wr(f, s.replace('、棋館', '、棋館、' + N))
rep('.githooks/pre-push', ("echo \"$changed\" | grep -q '^chess/'", f"echo \"$changed\" | grep -q '^{I}/' && {{ node {I}/_dev/test.mjs || fail=1; }}\necho \"$changed\" | grep -q '^chess/'"))
rep('.claude/CLAUDE.md', ('| `chess/` | 棋館', f"| `{I}/` | {N}（{'、'.join(g['name'] for g in subs)}） | `{I}/_dev/`（先讀 `{I}/_dev/CLAUDE.md`；合輯入口，無排行榜） |\n| `chess/` | 棋館"), ('棋類併進 `chess/`', f"棋類併進 `chess/`、{S['kind']}併進 `{I}/`"), ('- 棋館：`node', f'- {N}：`node {I}/_dev/test.mjs`\n- 棋館：`node'))
print(N, '好了：', '、'.join(g['name'] for g in subs))
