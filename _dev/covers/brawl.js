def('brawl','8+9/小英雄','ice',g=>{sky(g,'#4a1a3a','#c84a30','#ffc060');rays(g,90,120,'rgba(255,255,255,.22)',18);hills(g,150,'#6a2018',4,.06)},
 g=>{man(g,30,86,.6,{style:'helmet',hat:WH,shirt:BL,pants:BK,mood:'angry',arms:[[-26,-2,-22,-16],[24,4,36,-8]],legs:[[-12,54,-16,62],[12,54,18,62]]});},
 g=>{man(g,143,126,.88,{shirt:RD,pants:BK,style:'band',hat:RD,mood:'scared',rot:-.35,arms:[[-28,-8,-40,-22],[28,-6,38,-18]],legs:[[-14,54,-20,62],[14,52,22,60]]});star(g,121,102,16,'#fff',8,.5)},
 g=>man(g,80,124,.98,{style:'spike',hair:['#fff0a0','#e0b030','#8a5c10'],shirt:BK,pants:BK,mood:'angry',arms:[[34,-4,50,-6],[-24,18,-14,30]],legs:[[-14,54,-22,62],[12,54,20,60]]}),
 g=>{man(g,28,142,.74,{style:'bun',hair:['#e8e4f0','#a8a0b8','#5a5468'],shirt:['#d8a0e0','#a050b0','#50205c'],pants:BK,mood:'angry',arms:[[-24,6,-16,20],[28,0,26,-22]],legs:[[-12,54,-16,62],[12,54,18,62]]});
  g.save();g.translate(49,116);g.rotate(.4);E(g,0,0,6,12,WH);E(g,0,-4,6,5,BL);g.restore()});
