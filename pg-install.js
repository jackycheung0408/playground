// 全站「加到主畫面」引導：首頁直接載入，遊戲頁由 pg-board.js 帶進來。
// 只在手機、還沒安裝時出現；已安裝（桌面開過／安裝成功／按「我已經加了」）就永遠不再出現；按「之後再說」14 天內不再出現（全站共用）。
// LINE／FB／IG 內建瀏覽器不能加主畫面 → 引導改用 Safari／Chrome 開。
(function(){
if(window.__pgInstall)return;window.__pgInstall=1;
try{if(/[?&]openExternalBrowser=/.test(location.search)){var q=location.search.replace(/[?&]openExternalBrowser=[^&]*/,'').replace(/^&/,'?');history.replaceState(history.state,'',location.pathname+(q==='?'?'':q)+location.hash)}}catch(e){}
var K='pg.installSnooze',I='pg.installed',DAY=864e5,ua=navigator.userAgent,dp=null;
function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
function set(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function standalone(){try{return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches}catch(e){return false}}
var ios=/iP(hone|ad|od)/.test(ua)||(/Mac/.test(ua)&&navigator.maxTouchPoints>1);
var android=/Android/i.test(ua);
var inapp=/Line\/|FBAN|FBAV|FB_IAB|Instagram|Messenger|MicroMessenger|Threads|Barcelona/i.test(ua);
var line=/Line\//i.test(ua);
var iosOther=ios&&/CriOS|FxiOS|EdgiOS/i.test(ua);
// 從桌面圖示開過（或安裝成功、或按過「我已經加了」）→ 永遠不再提醒
var sa=standalone();if(sa)set(I,'1');
// 什麼時候提醒（2026-12-15 改）：玩完 2 局以後才提醒，而且不在遊戲中跳出來。
//   遊戲頁：pg-board.js 在結算放一顆「加到桌面」鈕，按了才打開教學；首頁：玩過 2 局的人 4 秒後出現。
//   局數＝pg.plays（pg-board.js 每次結算 +1）。首頁頁尾的「加到桌面」鈕用 PGInstall.show() 隨時能開。
var auto=!sa&&(ios||android)&&!get(I)&&Date.now()-(+get(K)||0)>=14*DAY;
function name(){var m=document.querySelector('meta[name="apple-mobile-web-app-title"]');return (m&&m.content)||(document.title||'Playground').split(/[｜|]/)[0].trim()}
function css(){var s=document.createElement('style');s.textContent=
'#pgi{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:2147483000;max-width:420px;margin:0 auto;background:#221f33;color:#eee;border:2px solid #ffd36b;border-radius:16px;padding:14px 14px 10px;font:15px/1.55 system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif;box-shadow:0 8px 30px #0008;text-align:left}'+
'#pgi h3{margin:0 0 6px;font-size:17px;color:#ffd36b}#pgi ol{margin:6px 0;padding-left:22px}#pgi li{margin:5px 0}'+
'#pgi .k{display:inline-block;padding:0 7px;border-radius:6px;background:#3a3550;color:#fff;font-weight:700;white-space:nowrap}'+
'#pgi .r{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;margin-top:8px}#pgi button,#pgi a.b{min-height:44px;padding:0 16px;border:0;border-radius:10px;font:inherit;font-weight:700;background:#ffd36b;color:#14121f;text-decoration:none;display:inline-flex;align-items:center}'+
'#pgi .pgi-arrow{text-align:center;font-size:28px;line-height:1;animation:pgiA 1s ease-in-out infinite}@keyframes pgiA{50%{transform:translateY(6px)}}@media (prefers-reduced-motion:reduce){#pgi .pgi-arrow{animation:none}}'+
'#pgi button.g{background:none;color:#aaa;font-weight:400}#pgi .x{position:absolute;top:4px;right:6px;min-height:36px;padding:0 10px;background:none;color:#aaa;font-size:20px}';
document.head.appendChild(s)}
function snooze(){set(K,String(Date.now()));hide()}
function done(){set(I,'1');hide()}
function hide(){var b=document.getElementById('pgi');if(b)b.remove()}
function show(force){
 if(document.getElementById('pgi')||standalone()||(force!==true&&get(I)))return;
 var n=name(),body,btn='';
 if(inapp){
  var ext=location.href+(location.search?'&':'?')+'openExternalBrowser=1';
  body='<h3>想把「'+n+'」放到手機桌面？</h3>現在是在 App 裡面開的網頁，沒辦法加到桌面。<ol>'+
   (line?'<li>點下面「用瀏覽器開」</li>':'<li>點右上角 <span class="k">⋯</span></li><li>選 <span class="k">用瀏覽器開啟</span></li>')+
   '<li>開好之後，這個提示會再告訴你怎麼加</li></ol>';
  if(line)btn='<a class="b" href="'+ext.replace(/"/g,'&quot;')+'">用瀏覽器開</a>';
 }else if(ios){
  body='<h3>把「'+n+'」放到手機桌面</h3>Safari 只要 7 天沒打開，就可能清掉存檔和成績；放到桌面就不會，還能全螢幕、沒網路也能玩：<ol>'+
   (iosOther?'<li>點網址列旁的 <span class="k">分享 ⬆️</span></li>':'<li>點畫面最下面的 <span class="k">分享 ⬆️</span>；只看到 <span class="k">⋯</span> 就先點它，再點 <span class="k">分享</span></li>')+
   '<li>往下滑，點 <span class="k">加入主畫面</span></li><li>點右上角 <span class="k">加入</span>，桌面就多一個圖示 ✅</li></ol>'+
   (iosOther?'':'<div class="pgi-arrow" aria-hidden="true">⬇︎</div>');
 }else if(dp){
  body='<h3>把「'+n+'」放到手機桌面</h3>像 App 一樣一點就開，存檔也比較不會被清掉。';
  btn='<button id="pgiGo">一鍵加到桌面</button>';
 }else{
  body='<h3>把「'+n+'」放到手機桌面</h3>像 App 一樣一點就開，存檔也比較不會被清掉：<ol>'+
   '<li>點右上角 <span class="k">⋮</span></li><li>點 <span class="k">加到主畫面</span> 或 <span class="k">安裝應用程式</span></li><li>按 <span class="k">安裝</span>／<span class="k">新增</span>，桌面就多一個圖示 ✅</li></ol>';
 }
 css();var b=document.createElement('div');b.id='pgi';b.setAttribute('role','dialog');
 b.innerHTML='<button class="x" aria-label="關閉">×</button>'+body+'<div class="r"><button class="g" id="pgiDone">我已經加了</button><button class="g" id="pgiNo">之後再說</button>'+btn+'</div>';
 document.body.appendChild(b);
 b.querySelector('.x').onclick=snooze;document.getElementById('pgiNo').onclick=snooze;document.getElementById('pgiDone').onclick=done;
 var g=document.getElementById('pgiGo');if(g)g.onclick=function(){if(!dp)return;dp.prompt();dp.userChoice.then(function(r){dp=null;if(r&&r.outcome==='accepted')done();else snooze()})};
}
var KB='pg.iabSnooze';
function iab(){
 if(!inapp||sa||Date.now()-(+get(KB)||0)<3*DAY||document.getElementById('pgiab'))return;
 var kind=line?'line':/Instagram/i.test(ua)?'ig':/Threads|Barcelona/i.test(ua)?'threads':/FBAN|FBAV|FB_IAB|Messenger/i.test(ua)?'fb':'other';
 // 換到瀏覽器時把朋友挑戰帶過去（pg-board 已經把 ?vs 從網址拿掉、存在這個分頁的 sessionStorage）
 var link=function(){var q=location.search;try{var v=JSON.parse(sessionStorage.getItem('pg.vs'));if(v&&v.s!=null&&!/[?&]vs=/.test(q))q+=(q?'&':'?')+'vs='+v.s+(v.d?'&d='+v.d:'')}catch(e){}
  var u=location.origin+location.pathname+q;
  return line?u+(q?'&':'?')+'openExternalBrowser=1':'intent://'+location.host+location.pathname+q+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(u)+';end'};
 var go=(line||android)?link():'';
 var s=document.createElement('style');s.textContent='#pgiab{position:fixed;left:0;right:0;top:0;z-index:2147483001;display:flex;align-items:center;gap:8px;padding:calc(6px + env(safe-area-inset-top)) 8px 6px 12px;background:#ffd36b;color:#14121f;font:600 14px/1.4 system-ui,-apple-system,"PingFang TC",sans-serif;box-shadow:0 2px 0 #14121f}#pgiab span{flex:1}#pgiab a,#pgiab button{min-height:44px;display:inline-flex;align-items:center;padding:0 12px;border:2px solid #14121f;background:#fff;color:#14121f;font:inherit;font-weight:700;text-decoration:none;white-space:nowrap}#pgiab button.x{border:0;background:none;padding:0 8px;font-size:20px}';
 document.head.appendChild(s);var b=document.createElement('div');b.id='pgiab';b.setAttribute('role','note');
 b.innerHTML='<span>'+(go?'用瀏覽器玩，成績和存檔才會留著':'點右上角 <b>⋯</b> → <b>用瀏覽器開啟</b>，存檔才會留著')+'</span>'+(go?'<a id="pgiabGo" href="'+go.replace(/"/g,'&quot;')+'">'+(line?'用瀏覽器開':'用 Chrome 開')+'</a>':'')+'<button class="x" aria-label="關閉">×</button>';
 document.body.appendChild(b);var ct=function(p){try{window.goatcounter&&goatcounter.count({path:p,title:p,event:true})}catch(e){}};ct('inapp-'+kind);
 var off=function(){b.remove();removeEventListener('pointerdown',away,true)},away=function(e){if(!b.contains(e.target))off()};
 b.querySelector('.x').onclick=function(){set(KB,String(Date.now()));off()};var g=document.getElementById('pgiabGo');if(g)g.onclick=function(){ct('inapp-open-'+kind);g.href=link()};
 addEventListener('pointerdown',away,true);
}
if(document.body)iab();else addEventListener('DOMContentLoaded',iab);
addEventListener('beforeinstallprompt',function(e){e.preventDefault();dp=e;if(document.getElementById('pgi')){hide();show()}});
addEventListener('appinstalled',done);
var home=/^\/(index\.html)?$/.test(location.pathname);
if(auto&&home&&(+get('pg.plays')||0)>=2)setTimeout(show,4000);
window.PGInstall={show:function(){show(true)},can:!sa&&(ios||android),ask:function(){return auto&&!get(I)&&Date.now()-(+get(K)||0)>=14*DAY}};
})();
