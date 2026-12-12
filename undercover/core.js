// 臥底是誰：規則核心。不碰畫面、不自己產生亂數（rng 由外面傳進來）
const MIN_P=3,MAX_P=12;
// 臥底＋白板一定要比平民少
const maxBad=n=>Math.floor((n-1)/2);
const defaultSpies=n=>n<=6?1:n<=10?2:3;
const canBlank=(n,spy)=>spy+1<=maxBad(n);
function clampSetup(s){
  const n=Math.max(MIN_P,Math.min(MAX_P,s.n|0||4));
  const spy=Math.max(1,Math.min(maxBad(n),s.spy|0||defaultSpies(n)));
  return {n,spy,blank:!!s.blank&&canBlank(n,spy),timer:[0,20,30,45,60].includes(s.timer)?s.timer:30,
    cats:Array.isArray(s.cats)?s.cats.filter(c=>c in WORDS):Object.keys(WORDS),
    names:Array.from({length:n},(_,i)=>String((s.names||[])[i]||"").trim().slice(0,8)||"玩家"+(i+1))};
}
function pairList(cats){
  const out=[];for(const c of (cats&&cats.length?cats:Object.keys(WORDS)))(WORDS[c]||[]).forEach((p,i)=>out.push({id:c+"#"+i,cat:c,a:p[0],b:p[1]}));
  return out;
}
const pick=(arr,rng)=>arr[Math.floor(rng()*arr.length)];
function shuffle(a,rng){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// 開新局：used＝最近玩過的組（避免連續重複）
function newGame(setup,rng,used){
  const s=clampSetup(setup),all=pairList(s.cats),u=new Set(used||[]);
  const fresh=all.filter(p=>!u.has(p.id)),p=pick(fresh.length?fresh:all,rng),flip=rng()<.5;
  const roles=Array(s.n).fill("civ"),idx=shuffle([...Array(s.n).keys()],rng);
  for(let k=0;k<s.spy;k++)roles[idx[k]]="spy";if(s.blank)roles[idx[s.spy]]="blank";
  return {names:s.names,roles,civ:flip?p.b:p.a,spy:flip?p.a:p.b,pair:p.id,cat:p.cat,
    alive:Array(s.n).fill(true),out:[],round:1,start:Math.floor(rng()*s.n),timer:s.timer,winner:null,guess:null};
}
const wordOf=(g,i)=>g.roles[i]==="civ"?g.civ:g.roles[i]==="spy"?g.spy:"";
const ROLE_NAME={civ:"平民",spy:"臥底",blank:"白板"};
function counts(g){const c={civ:0,spy:0,blank:0};g.roles.forEach((r,i)=>{if(g.alive[i])c[r]++});return c}
function winnerOf(g){
  if(g.winner)return g.winner;
  const c=counts(g),bad=c.spy+c.blank;
  if(!bad)return "civ";
  if(c.civ<=bad)return c.spy?"spy":"blank";
  return null;
}
// 這輪發言順序：從 start 開始的存活者
function speakOrder(g){const n=g.roles.length,o=[];for(let k=0;k<n;k++){const i=(g.start+k)%n;if(g.alive[i])o.push(i)}return o}
function eliminate(g,i){
  if(!g.alive[i]||g.winner)return null;
  g.alive[i]=false;g.out.push(i);g.round++;
  const n=g.roles.length;for(let k=1;k<=n;k++){const j=(g.start+k)%n;if(g.alive[j]){g.start=j;break}}
  return g.roles[i];
}
// 白板出局可以猜平民的詞
const norm=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu,"").replace(/台/g,"臺");
const guessOk=(guess,word)=>!!norm(guess)&&norm(guess)===norm(word);
function blankGuess(g,guess){g.guess=String(guess||"");if(guessOk(guess,g.civ))g.winner="blank";return g.winner==="blank"}
function finish(g){g.winner=winnerOf(g);return g.winner}
