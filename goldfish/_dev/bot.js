// 機器人玩家（test.mjs 和 twist-worker.mjs 共用，放進載入遊戲核心的 vm 裡跑）
// 機器人：在最近的魚前方下網，等魚進網再撈；網快破就先撈
  function play(seed,skill,tw,fps=60){const g=new Game(seed,false,tw),dt=1/fps;let wait=0,frames=0;
    while(!g.over&&frames<GF.DUR*fps+600){frames++;
      if(!g.net.down){if(g.brokenT<=0){let best=null,bd=9;for(const f of g.fish){if(f.k==='turtle'||f.in<1)continue;const d=Math.hypot(f.x-g.net.x,f.y-g.net.y)+(f.k==='gold'?-.5:0);if(d<bd){bd=d;best=f}}
          if(best&&wait<=0){g.dip(best.x+Math.cos(best.a)*.22*skill,best.y+Math.sin(best.a)*.22*skill);wait=0}else wait-=dt}}
      else{wait+=dt;const p=g.inNet();if((p.fish.length>=(skill>.7?2:1)&&wait>.4)||p.load>=g.hp*.85||wait>(skill>.7?3:2)){g.lift();wait=.15}}
      g.step(dt);g.ev.length=0}
    return g}
this.play=play;
