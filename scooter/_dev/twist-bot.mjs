// 自由模式狀況的機器人（test.mjs、twist-sim.mjs 共用）：新手看得近、常選錯道；高手看得遠、偶爾選錯
import fs from "fs";import vm from "vm";import {fileURLToPath} from "url";
export function loadCore(file){const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(file||fileURLToPath(new URL("../core.js",import.meta.url)),"utf8")+";Object.assign(this,{Game,Road,SC,KINDS,speedAt,dayKey,dailySeed,spanOf,TWISTS,twistOf,pickTwist})",ctx);return ctx}
export const BOTS={novice:{look:.3,err:.05,brake:.6},skilled:{look:.55,err:.012,brake:.15}};
export function play(C,seed,tw,bot,max=4000){const g=new C.Game(seed,tw),R=C.Road&&((a)=>()=>(a=(a*1103515245+12345)>>>0)/4294967296)(seed^0x9e37);let tgt=2,row=null;
 while(!g.over&&g.D<max&&g.t<1200){const look=g.v*bot.look+1.5,nr=g.road.rows.find(r=>r.end+.4>g.D&&r.z<g.D+look);
  if(nr&&nr!==row){row=nr;tgt=nr.safe+.5;if(R()<bot.err)tgt+=R()<.5?-1:1;tgt+=(R()-.5)*.3}
  g.steer(tgt);if(g.canBrake()&&(g.lit.red?R()<.9:R()<bot.brake*.02))g.doBrake();g.step(1/60);g.ev.length=0}
 return g.summary()}
