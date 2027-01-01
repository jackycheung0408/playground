#!/usr/bin/env python3
"""新遊戲登記：python3 _dev/tools/new_game.py <spec.json>
一次改完所有要登記的地方（games.json、首頁顏色與描述、pg-board、pg-share、SQL、pre-push、CLAUDE.md、分享檔版號、快取版號），
並產生 <id>/index.html（配 pg-arcade.js 的外殼）、manifest、sw.js。已登記過的只重做頁面檔；加 --page＝只產生頁面、先不登記（多款同時做時用，登記由一個人依序跑，才不會互相蓋掉）。spec 欄位看 _dev/tools/specs/ 的例子。"""
import json,sys,re,os,subprocess
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'));os.chdir(R)
q=json.load(open(sys.argv[1],encoding='utf-8'));I=q['id'];N=q['name']
rd=lambda p:open(p,encoding='utf-8').read()
def wr(p,s):
    os.makedirs(os.path.dirname(p) or '.',exist_ok=True);open(p,'w',encoding='utf-8').write(s)
def sub(p,a,b,n=1):
    s=rd(p);assert s.count(a)==n,(p,a[:60],s.count(a));wr(p,s.replace(a,b))
ver=q.get('v',1)
btn=''.join(f'<button class="btn{" main" if i==0 else ""}" data-o=\'{json.dumps(o)}\'>{t}</button>' for i,(t,o) in enumerate(q['modes']))
wr(f'{I}/index.html',f'''<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<title>{N}</title>
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="theme-color" content="{q['bg']}">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="{N}">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="description" content="{q['desc']}">
<script data-goatcounter="https://jacky-playground.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
<link rel="stylesheet" href="../pg-pixel.css">
<style>
:root{{--bg:{q['bg']};--ink:{q['ink']};--paper:{q['paper']};--acc:{q['acc']}}}
*{{box-sizing:border-box;min-width:0}}
html,body{{height:100%}}
body{{margin:0;background:var(--bg);color:#fff;font:15px/1.5 "Cubic11",system-ui,"PingFang TC","Noto Sans TC",sans-serif;overflow:hidden;height:100dvh;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:none}}
button{{font:inherit;color:inherit;cursor:pointer;border:0;background:none;touch-action:manipulation}}
[hidden]{{display:none!important}}
#cv{{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}}
.btn{{display:block;width:100%;min-height:48px;padding:10px;border:3px solid var(--ink);background:var(--paper);color:var(--ink);font-weight:700;font-size:16px}}
.btn.main{{background:var(--acc);font-weight:900;font-size:19px}}
a.home{{position:fixed;top:env(safe-area-inset-top);left:4px;min-height:44px;display:flex;align-items:center;padding:0 8px;color:#fff;font-size:14px;text-decoration:none;z-index:4;text-shadow:0 1px 3px #000}}
#mT{{position:fixed;top:calc(4px + env(safe-area-inset-top));right:6px;z-index:4}}
#pause{{position:fixed;top:calc(4px + env(safe-area-inset-top));right:58px;width:44px;height:44px;z-index:4;background:var(--paper);color:var(--ink);border:3px solid var(--ink);font-weight:900}}
.pgj-mute{{background:var(--paper)!important;border:3px solid var(--ink)!important}}
.scr{{position:fixed;inset:0;overflow:auto;display:flex;flex-direction:column;align-items:center;padding:calc(52px + env(safe-area-inset-top)) 18px calc(20px + env(safe-area-inset-bottom));text-align:center;background:{q.get('veil','rgba(20,16,24,.72)')};z-index:3}}
.in{{width:100%;max-width:380px;display:flex;flex-direction:column;gap:9px;margin:auto 0}}
h1{{margin:0;font-size:46px;line-height:1.15;font-weight:900;letter-spacing:3px;color:{q.get('h1','var(--acc)')};text-shadow:3px 3px 0 var(--ink)}}
.scr p{{margin:0;font-size:15px}}
#modes{{display:flex;flex-direction:column;gap:9px}}
.rule{{background:rgba(0,0,0,.5);border:3px solid var(--ink);padding:9px 12px;text-align:left;font-size:14px;line-height:1.6}}
.rule b{{color:var(--acc)}}
h2{{margin:0;font-size:28px}}
#od{{font-size:42px;font-weight:900;color:var(--acc);line-height:1.1}}
@media (max-height:600px){{h1{{font-size:36px}}.in{{gap:7px}}}}
{q.get('css','')}
</style>
</head>
<body>
<canvas id="cv"></canvas>
{q.get('html','')}
<button id="pause" aria-label="暫停" hidden>Ⅱ</button>
<span id="mT"></span>
<a class="home" href="../" id="home">← 回 Playground</a>
<div id="title" class="scr"><div class="in">
  <h1>{N}</h1>
  <p>{q['sub']}</p>
  <div id="modes">{btn}</div>
  <button class="btn" id="rank">排行榜</button>
  <div class="rule">{q['rules']}</div>
</div></div>
<div id="pz" class="scr" hidden><div class="in">
  <h2>暫停</h2>
  <button class="btn main" id="resume">繼續</button>
  <button class="btn" id="quit">回選單</button>
</div></div>
<div id="over" class="scr" hidden><div class="in">
  <h2 id="ot"></h2>
  <div id="od"></div>
  <p id="op"></p>
  <button class="btn main" id="again">再玩一次</button>
  <button class="btn" id="menu">回選單</button>
  <div id="slot"></div>
</div></div>
<script src="../pg-font.js?v=1"></script>
<script src="../pg-juice.js"></script>
<script src="../pg-arcade.js?v=1"></script>
<script src="core.js?v={ver}"></script>
<script src="../pg-board.js" defer></script>
<script src="app.js?v={ver}"></script>
<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{{}})</script>
</body>
</html>
''')
ic=lambda f,s,p:{'src':f,'sizes':s,'type':'image/png','purpose':p}
wr(f'{I}/manifest.webmanifest',json.dumps({'name':N,'short_name':N,'description':q['desc'],'start_url':'./','scope':'./','display':'standalone','orientation':'any','background_color':q['bg'],'theme_color':q['bg'],'lang':'zh-Hant','icons':[ic('icon-192.png','192x192','any'),ic('icon-512.png','512x512','any'),ic('icon-maskable.png','512x512','maskable')],'handle_links':'preferred','launch_handler':{'client_mode':['navigate-existing','auto']}},ensure_ascii=False,indent=2)+'\n')
wr(f'{I}/sw.js',f'''// {N}：自己的檔案網路優先（離線用上次的）；離線邏輯在 ../pg-sw-core.js；排行榜（supabase）一律不快取
const C="{I}-v{ver}",SHELL=["./","index.html","core.js","app.js","../pg-arcade.js","../pg-juice.js","../pg-font.js","manifest.webmanifest","icon-192.png","icon-512.png"];
importScripts("../pg-sw-core.js");
''')
if '--page' in sys.argv: print('只產生頁面，還沒登記');sys.exit()
if f'"id": "{I}"' in rd('games.json'): print('頁面重做好了（之前登記過）');sys.exit()
# ---- 登記 ----
s=rd('pg-board.js');m=re.search(r"\n    squad: \{ n: ",s);s=s[:m.start()]+f"\n    {I}: {{ n: '{N}', f: {q['fmt']}, what: '自由模式' }},"+s[m.start():]
s=s.replace(' squad autochess',f' {I} squad autochess',1);k=int(re.search(r'PSV = (\d+)',s)[1]);s=s.replace(f'PSV = {k}',f'PSV = {k+1}');wr('pg-board.js',s)
sub('pg-share.js',"\n    squad: '",f"\n    {I}: '{q['joke']}',\n    squad: '")
s=rd('_dev/supabase/pg_scores.sql');i=s.index("  ,('squad',");lo,hi,gap=q['limits'];wr('_dev/supabase/pg_scores.sql',s[:i]+f"  ,('{I}', {lo}, {hi}, false, {gap})   -- {N}自由模式，越高越好\n"+s[i:])
for f in subprocess.run(['git','grep','-l',f'pg-share.js?v={k}'],capture_output=True,text=True).stdout.split():
    wr(f,rd(f).replace(f'pg-share.js?v={k}',f'pg-share.js?v={k+1}'));d=os.path.dirname(f)
    if f.endswith('/sw.js') and '/' in f: wr(f,re.sub(r'(const C="[a-z0-9]+-v)(\d+)',lambda m:m[1]+str(int(m[2])+1),rd(f)))
c=int(re.search(r'pgroot-v(\d+)',rd('sw.js'))[1])
for f in ('sw.js','pwa.js'): sub(f,f'pgroot-v{c}',f'pgroot-v{c+1}')
s=rd('index.html');a,b=q['color'];s=s.replace('--squad:#5f6779;',f'--squad:#5f6779; --{I}:{a};').replace('--squad:#b9c0cf;',f'--squad:#b9c0cf; --{I}:{b};').replace('.game.squad{--c:var(--squad)}',f'.game.squad{{--c:var(--squad)}} .game.{I}{{--c:var(--{I})}}').replace('、上班戰隊',f'、上班戰隊、{N}');assert s.count(f'--{I}')==4,s.count(f'--{I}');wr('index.html',s)
sub('manifest.webmanifest','、上班戰隊',f'、上班戰隊、{N}')
sub('.githooks/pre-push',"echo \"$changed\" | grep -q '^squad/'",f"echo \"$changed\" | grep -q '^{I}/' && {{ node {I}/_dev/test.mjs || fail=1; }}\necho \"$changed\" | grep -q '^squad/'")
sub('.claude/CLAUDE.md','| `squad/` |',f'| `{I}/` | {N} | `{I}/_dev/`（先讀 `{I}/_dev/CLAUDE.md`） |\n| `squad/` |')
sub('.claude/CLAUDE.md','- 上班戰隊：`node',f'- {N}：`node {I}/_dev/test.mjs`\n- 上班戰隊：`node')
e={'id':I,'name':N,'line':q['line'],'code':q['code'],'tag':q['tag'],'cat':q['cat'],'color':I,'href':I+'/','cta':'PLAY','added':q['added'],'desc':q['desc'],'chips':q['chips'],'kw':q['kw'],'image':f'covers/{I}.webp'}
s=rd('games.json').rstrip();assert s.endswith(']');wr('games.json',s[:-1].rstrip()+',\n'+'\n'.join(' '+l for l in json.dumps(e,ensure_ascii=False,indent=1).split('\n'))+'\n]\n');json.loads(rd('games.json'))
print('登記完成：',N,'分享檔 v',k+1)
