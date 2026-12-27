/* 共用像素畫工具：場景畫在縮小的畫布再放大，邊緣乾淨、不用平滑漸層。用法見 joss/index.html。
 * PXA.spr(w,h,(x,y)=>色碼或 null)＝逐點產生小圖；PXA.pick(色階,亮度0~1,x,y)＝用網點過渡挑色；PXA.on(ctx)＝這張畫布的畫筆 */
(function(root){
  'use strict';
  const RGB={},rgb=h=>RGB[h]||(RGB[h]=h.length===4?[1,2,3].map(i=>parseInt(h[i]+h[i],16)):[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
  const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],dith=(x,y)=>(BAY[(y&3)*4+(x&3)]+.5)/16;
  const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
  const pick=(pal,v,x,y)=>{const q=Math.max(0,Math.min(.9999,v))*(pal.length-1),i=Math.floor(q);return pal[q-i>dith(x,y)?i+1:i]};
  function spr(w,h,f){const c=document.createElement('canvas');c.width=Math.max(1,w);c.height=Math.max(1,h);const x=c.getContext('2d'),im=x.createImageData(c.width,c.height),d=im.data;
    for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){const q=f(i,j);if(!q)continue;const p=rgb(q),o=(j*c.width+i)*4;d[o]=p[0];d[o+1]=p[1];d[o+2]=p[2];d[o+3]=255}
    x.putImageData(im,0,0);return c}
  function on(g){const R=Math.round,box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(R(x),R(y),R(w),R(h))};
    return{g,box,
      obox:(x,y,w,h,c,hi,o='#2a1410')=>{box(x-1,y-1,w+2,h+2,o);box(x,y,w,h,c);if(hi){box(x,y,w,1,hi);box(x,y,1,h,hi)}},
      disc:(x,y,r,c)=>{x=R(x);y=R(y);g.fillStyle=c;for(let j=-Math.ceil(r);j<=r;j++){const w=Math.sqrt(Math.max(0,r*r-j*j))|0;if(w||Math.abs(j)<r)g.fillRect(x-w,y+j,w*2+1,1)}}}}
  root.PXA={rgb,dith,hash,pick,spr,on};
})(window);
