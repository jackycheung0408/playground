// 調平衡：node zombie/_dev/tools/tune.mjs → 每關機器人最低過關預算、現在設定的預算、機器人剩幾成
import {Z,play,minBudget} from "../bot.mjs";
Z.LEVELS.forEach((L,i)=>{const m=minBudget(i),g=play(new Z.Game({level:i}));
  console.log(`${String(i+1).padStart(2)} ${L.name.padEnd(8,'　')} 最低 ${String(m).padStart(5)}  設定 ${String(L.budget).padStart(5)}  建議 ${Math.ceil(m*1.35/50)*50}  結果 ${g.state} 剩 ${g.money} ${g.stars||0}★ ${g.t.toFixed(0)}s`)});
const e=play(new Z.Game({endless:true,seed:3}),3600);console.log('無盡',e.summary(),e.t.toFixed(0)+'s');
