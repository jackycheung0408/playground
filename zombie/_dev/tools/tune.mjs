// 調平衡：node zombie/_dev/tools/tune.mjs → 每關機器人最低過關預算、現在設定的預算、機器人剩幾成
import {Z,play,minBudget} from "../bot.mjs";
if(!process.argv.includes("--remix"))Z.LEVELS.forEach((L,i)=>{const m=minBudget(i),g=play(new Z.Game({level:i}));
  console.log(`${String(i+1).padStart(2)} ${L.name.padEnd(8,'　')} 最低 ${String(m).padStart(5)}  設定 ${String(L.budget).padStart(5)}  建議 ${Math.ceil(m*1.35/50)*50}  結果 ${g.state} 剩 ${g.money} ${g.stars||0}★ ${g.t.toFixed(0)}s`)});
if(!process.argv.includes("--remix")){const e=play(new Z.Game({endless:true,seed:3}),3600);console.log('無盡',e.summary(),e.t.toFixed(0)+"s")}
// node zombie/_dev/tools/tune.mjs --remix → 每關 REMIX_N 種重玩陣型的建議預算（最低 ×1.25），貼進 engine.js 的 REMIX_BUDGET
if(process.argv.includes('--remix')){const minR=(lv,k)=>{let lo=50,hi=20000;const ok=b=>play(new Z.Game({level:lv,remix:k,budget:b})).state==='win';if(!ok(hi))return Infinity;while(hi-lo>25){const m=Math.round((lo+hi)/2/25)*25;if(ok(m))hi=m;else lo=m}return hi};
  const out=Z.LEVELS.map((L,i)=>Array.from({length:Z.REMIX_N},(_,k)=>{const m=minR(i,k+1);return Math.ceil(m*1.25/50)*50}));
  console.log('const REMIX_BUDGET=['+out.map(a=>'['+a.join(',')+']').join(',')+'];')}
