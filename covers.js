// 首頁像素封面：每款一個函式 (p, f)，畫在 48×48 格上，f＝第 0～3 格。沒畫的遊戲首頁會顯示英文代號。
(()=>{
const INK='#1d1a2e',W='#fff8ec';
function pen(ctx){
  const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  // 像素橢圓
  const o=(cx,cy,rx,ry,c)=>{for(let y=-ry;y<=ry;y++){const w=Math.round(rx*Math.sqrt(Math.max(0,1-(y/(ry+.35))**2)));r(cx-w,cy+y,w*2+1,1,c)}};
  // 去角方塊（外框 INK）
  const b=(x,y,w,h,c)=>{r(x+1,y,w-2,h,INK);r(x,y+1,w,h-2,INK);r(x+1,y+1,w-2,h-2,c)};
  // 字串圖：每個字元對應一色，. 為透明
  const s=(x,y,rows,pal)=>rows.forEach((l,j)=>[...l].forEach((k,i)=>pal[k]&&r(x+i,y+j,1,1,pal[k])));
  return{r,o,b,s};
}
const covers={
balloon(p,f){
  const ball=(x,y,rx,ry,c,hi,lo)=>{p.r(x,y+ry+3,1,9,INK);p.o(x,y,rx+1,ry+1,INK);p.o(x,y,rx,ry,lo);p.o(x-1,y-1,rx-1,ry-1,c);
    p.r(x-Math.ceil(rx/2)-1,y-Math.ceil(ry/2)-1,2,3,hi);p.r(x-Math.ceil(rx/2)+1,y-Math.ceil(ry/2)-2,2,1,hi);p.r(x-1,y+ry+1,3,2,INK)};
  const d=f%2;
  ball(8,20+d,6,7,'#ffd23f','#fff3b0','#e0a100');
  ball(40,19-d,6,7,'#a877f0','#e2d0ff','#7a48c9');
  if(f<2){ball(24,22,11,13,'#f4415f','#ffc2cb','#bd1f45')}
  else if(f==2){ // 砰
    const pts=[[24,4,3,9],[24,33,3,9],[4,21,10,3],[35,21,10,3],[11,9,4,4],[14,12,4,4],[34,9,4,4],[31,12,4,4],[11,33,4,4],[14,30,4,4],[34,33,4,4],[31,30,4,4]];
    pts.forEach(([x,y,w,h])=>p.r(x-1,y-1,w+2,h+2,INK));pts.forEach(([x,y,w,h])=>p.r(x,y,w,h,'#ffd23f'));
    p.o(24,22,9,9,INK);p.o(24,22,8,8,'#ffd23f');p.o(24,22,4,4,W);
  }else{[[14,14,4,3],[31,13,3,4],[12,27,3,4],[33,29,4,3],[22,8,4,3],[24,35,3,4]].forEach(([x,y,w,h])=>{p.b(x-1,y-1,w+2,h+2,'#f4415f')});}
  // 準星
  const[cx,cy]=[[35,36],[27,25],[24,22],[24,22]][f];
  [[cx-7,cy-1,5,3],[cx+3,cy-1,5,3],[cx-1,cy-7,3,5],[cx-1,cy+3,3,5]].forEach(a=>p.r(...a,INK));
  [[cx-6,cy,4,1],[cx+3,cy,4,1],[cx,cy-6,1,4],[cx,cy+3,1,4]].forEach(a=>p.r(...a,W));
  p.r(cx,cy,1,1,W);
},
bento(p,f){
  p.r(5,43,38,2,'rgba(29,26,46,.28)');
  p.b(3,14,42,29,'#3a2430');p.r(5,16,38,25,'#c9362f');p.r(5,16,38,1,'#8f1f24');
  // 白飯＋梅干
  p.r(6,17,18,23,W);[[8,20],[13,18],[19,21],[9,26],[20,28],[8,33],[14,36],[19,34]].forEach(([x,y])=>p.r(x,y,2,1,'#ddd2c2'));
  p.o(15,28,4,4,'#9c1834');p.o(15,28,3,3,'#e0314f');p.r(13,26,2,1,'#ff9aa8');
  // 花椰菜
  p.r(26,30,16,10,'#8f1f24');p.r(29,35,3,5,'#b7df7a');p.r(36,35,3,5,'#b7df7a');
  p.o(30,33,4,3,'#2f7d3c');p.o(37,33,4,3,'#2f7d3c');p.r(28,31,3,2,'#63b94f');p.r(35,31,3,2,'#63b94f');
  // 空格
  p.r(26,17,16,11,'#7a1a20');p.r(26,17,16,1,'#5c1218');
  // 玉子燒落下
  const y=[2,9,18,18][f],x=f==0?27:26;
  p.b(x,y,16,9,'#ffd34d');p.r(x+1,y+6,14,2,'#e59f1c');p.r(x+1,y+1,14,1,'#fff0a6');
  p.r(x+4,y+3,5,1,'#e59f1c');p.r(x+8,y+3,1,3,'#e59f1c');p.r(x+12,y+2,1,4,'#e59f1c');
  if(f<2){p.r(30,y-2,1,3,INK);p.r(38,y-2,1,3,INK)} 
  if(f==3){[[8,5],[24,7],[42,4]].forEach(([a,b])=>{p.r(a,b-3,1,7,W);p.r(a-3,b,7,1,W);p.r(a-1,b-1,3,3,W)})}
},
town(p,f){
  const u=f%2,blink=f==3,y=u;
  // 小房子與草地
  p.r(0,38,48,10,'#58a84b');p.r(0,38,48,2,'#83cf63');
  [[3,42],[12,45],[34,44],[43,41]].forEach(([x,yy])=>{p.r(x,yy,1,2,'#357a37');p.r(x+2,yy,1,2,'#357a37')});
  // 身體
  p.b(14,34+y,20,10-y,'#3f78d8');p.r(16,43,5,3,INK);p.r(27,43,5,3,INK);
  // 手：左手垂、右手揮
  p.b(9,35+y,6,6,'#f6a5bd');
  const h=[[41,30],[41,25],[41,22],[41,25]][f];p.b(32,36+y,13,5,'#f6a5bd');p.b(h[0],h[1],6,41+y-h[1],'#f6a5bd');
  // 頭
  p.b(8,4+y,9,9,'#e77b9f');p.b(31,4+y,9,9,'#e77b9f');
  p.b(7,7+y,34,28,'#f6a5bd');p.r(9,8+y,30,1,'#ffd0dd');p.r(8,32+y,32,2,'#e989a9');
  if(blink){p.r(13,18+y,5,2,INK);p.r(30,18+y,5,2,INK)}
  else{p.r(13,14+y,5,6,INK);p.r(30,14+y,5,6,INK);p.r(14,15+y,2,2,W);p.r(31,15+y,2,2,W)}
  p.r(9,23+y,4,2,'#ff7fa5');p.r(35,23+y,4,2,'#ff7fa5');
  p.b(16,22+y,16,10,'#e77b9f');p.r(20,25+y,2,4,INK);p.r(26,25+y,2,4,INK);
}
};
window.Covers={
  has:id=>Object.hasOwn(covers,id),
  mount(root){
    const items=[...root.querySelectorAll('canvas[data-cover]')].map(c=>{c.width=c.height=48;const x=c.getContext('2d');
      return{c,x,on:false,id:c.dataset.cover}});
    const draw=(it,f)=>{it.x.clearRect(0,0,48,48);covers[it.id](pen(it.x),f)};
    items.forEach(it=>draw(it,0));
    const rm=matchMedia('(prefers-reduced-motion:reduce)');
    if(!('IntersectionObserver'in window))return;
    const io=new IntersectionObserver(es=>es.forEach(e=>{const it=items.find(i=>i.c===e.target);if(it)it.on=e.isIntersecting}));
    items.forEach(it=>io.observe(it.c));
    let f=0;
    setInterval(()=>{if(document.hidden)return;if(rm.matches){if(f){f=0;items.forEach(i=>draw(i,0))}return}
      f=(f+1)%4;items.forEach(it=>it.on&&draw(it,f))},420);
  }
};
})();
