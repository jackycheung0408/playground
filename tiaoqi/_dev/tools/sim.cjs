// AI 自我對戰：node tiaoqi/_dev/tools/sim.cjs
const T=require('../../core.js');
for(const [n,lv] of [[2,['hard','easy']],[2,['easy','hard']],[2,['hard','hard']],[3,['hard','easy','easy']],[6,['hard','hard','hard','hard','hard','hard']]]){
 T.setSeed(7);const g=T.newGame(n);let t=Date.now(),it=0;
 while(g.winner<0&&it<3000){const m=T.aiMove(g,lv[g.turn]);if(m)T.play(g,m);else T.pass(g);it++}
 console.log(n,lv.join('/'),'winner',g.winner,'moves',g.moves.join(','),'ms',Date.now()-t);
}
