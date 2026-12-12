// 臥底是誰檢查：node undercover/_dev/test.mjs
import fs from "fs";import path from "path";import vm from "vm";import {fileURLToPath} from "url";
const dir=fileURLToPath(new URL("../",import.meta.url)),rd=f=>fs.readFileSync(path.join(dir,f),"utf8"),html=rd("index.html"),core=rd("core.js"),words=rd("words.js");
const fails=[],check=(ok,m)=>{if(!ok)fails.push(m)};
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))try{new vm.Script(m[1])}catch(e){check(false,"語法錯誤："+e.message)}
for(const f of ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png","apple-touch-icon.png","sw.js"])check(fs.existsSync(path.join(dir,f)),"少了 "+f);
JSON.parse(rd("manifest.webmanifest"));check(!/supabase|rpc\(/i.test(html),"不連 Supabase");
for(const f of ["core.js","words.js"])check(rd("sw.js").includes('"'+f+'"'),"sw.js 快取少了 "+f);
for(const k of html.matchAll(/ls\.(?:get|set)\('([^']+)'/g))check(k[1].startsWith("uc."),"前綴要是 uc.："+k[1]);
check(!/document\.|window\.|localStorage|Math\.random/.test(core),"核心不能碰 DOM 或 Math.random");
const ctx={};vm.createContext(ctx);vm.runInContext(words+core+";this.X={WORDS,maxBad,defaultSpies,canBlank,clampSetup,pairList,newGame,wordOf,winnerOf,speakOrder,eliminate,guessOk,blankGuess,finish,counts}",ctx);const X=ctx.X;

// 詞庫：每組兩詞不同、整個詞庫每個詞只出現一次、組不重複
const seen=new Map(),pairs=new Set();let total=0;
for(const [cat,list] of Object.entries(X.WORDS)){
  check(list.length>=15,cat+" 太少（"+list.length+"）");
  list.forEach((p,i)=>{total++;const n=cat+"#"+i;
    check(Array.isArray(p)&&p.length===2,n+" 要剛好兩個詞");
    const [a,b]=p.map(w=>String(w).trim());
    check(a&&b&&a===p[0]&&b===p[1],n+" 有空白或空字串");
    check(a!==b,n+" 兩個詞一樣："+a);
    const wd=w=>[...w].reduce((t,ch)=>t+(ch.charCodeAt(0)<128?.5:1),0);check(wd(a)<=6&&wd(b)<=6,n+" 詞太長："+a+"/"+b);
    const key=[a,b].sort().join("|");check(!pairs.has(key),n+" 整組重複："+key);pairs.add(key);
    for(const w of [a,b]){check(!seen.has(w),"「"+w+"」重複出現在 "+seen.get(w)+" 和 "+n);seen.set(w,n)}
  })}
check(total>=150,"詞庫至少 150 組，現在 "+total);

// 開局：每種人數、臥底數、白板組合
let seed=1;const rng=()=>(seed=(seed*16807)%2147483647)/2147483647;
for(let n=3;n<=12;n++){
  const d=X.defaultSpies(n);check(d>=1&&d<=X.maxBad(n),n+" 人預設臥底數不合法");
  check(!X.canBlank(3,1)&&!X.canBlank(4,1),"3、4 人不能開白板");
  for(let spy=1;spy<=X.maxBad(n);spy++)for(const blank of [false,true]){
    const s=X.clampSetup({n,spy,blank,timer:30});check(s.spy===spy,n+" 人 "+spy+" 臥底被改掉");
    check(s.blank===(blank&&X.canBlank(n,spy)),n+"人白板判斷錯");
    for(let t=0;t<30;t++){
      const g=X.newGame(s,rng,[]),c=X.counts(g);
      check(c.spy===spy&&c.blank===(s.blank?1:0)&&c.civ===n-spy-(s.blank?1:0),n+" 人身分數量錯");
      check(c.civ>c.spy+c.blank,n+" 人平民不比壞人多");
      check(g.civ!==g.spy&&g.civ&&g.spy,"兩個詞要不同");
      g.roles.forEach((r,i)=>check(X.wordOf(g,i)===(r==="civ"?g.civ:r==="spy"?g.spy:""),"詞發錯"));
      // 亂投到結束：一定在 n 輪內有結果，且結果合理
      let k=0;while(!X.finish(g)&&k<n){const o=X.speakOrder(g);check(o.length===g.alive.filter(Boolean).length&&o[0]===g.start,"發言順序錯");
        const v=o[Math.floor(rng()*o.length)],r=X.eliminate(g,v);check(r===g.roles[v]&&!g.alive[v],"淘汰錯");
        if(r==="blank"&&rng()<.3)check(X.blankGuess(g,g.civ),"白板猜對要贏");k++}
      const w=g.winner,cc=X.counts(g);check(!!w,n+" 人沒有結束");
      if(w==="civ")check(cc.spy+cc.blank===0,"平民贏但壞人還在");
      if(w==="spy")check(cc.spy>0&&cc.civ<=cc.spy+cc.blank,"臥底贏條件錯");
      if(w==="blank")check(g.guess!==null||(cc.spy===0&&cc.blank>0),"白板贏條件錯");
    }}
}
// 不連續重複：玩過的組不會再出現，直到全部玩完
{const s=X.clampSetup({n:5,cats:["節慶習俗"]}),all=X.pairList(s.cats).map(p=>p.id),used=[];
 for(let i=0;i<all.length;i++){const g=X.newGame(s,rng,used);check(!used.includes(g.pair),"玩過的組又出現");used.push(g.pair)}
 check(new Set(used).size===all.length,"沒輪完整個分類");check(!!X.newGame(s,rng,used).pair,"全部玩完要能重來")}
// 3 人：淘汰一個平民→臥底贏
{const g=X.newGame(X.clampSetup({n:3}),rng,[]);const c=g.roles.indexOf("civ");X.eliminate(g,c);check(X.finish(g)==="spy","3 人淘汰平民臥底要贏")}
{const g=X.newGame(X.clampSetup({n:6,spy:1,blank:true}),rng,[]);X.eliminate(g,g.roles.indexOf("spy"));check(X.finish(g)===null,"白板還在不該結束");
 X.eliminate(g,g.roles.indexOf("blank"));check(!X.blankGuess(g,"亂猜")&&X.finish(g)==="civ","白板猜錯平民贏")}
check(X.guessOk(" 珍珠奶茶！","珍珠奶茶")&&X.guessOk("７－１１","7-11")&&X.guessOk("台北車站","臺北車站")&&!X.guessOk("","雞排")&&!X.guessOk("雞","雞排"),"白板猜詞比對錯");
check(X.clampSetup({n:99}).n===12&&X.clampSetup({n:1}).n===3&&X.clampSetup({n:4,spy:5}).spy===1,"人數範圍錯");
check(X.clampSetup({n:3,names:["  小明  "]}).names[0]==="小明"&&X.clampSetup({n:3}).names[2]==="玩家3","名字預設錯");

if(fails.length){console.error("✗ "+[...new Set(fails)].slice(0,20).join("\n✗ "));process.exit(1)}console.log("✓ 臥底是誰全部通過（詞庫 "+total+" 組）");
