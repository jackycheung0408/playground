// 像素封面共用：px()＝向量圖縮成 180×180 限色像素、title()＝街機立體標題、COV＝每款的圖層。由 build.mjs 接在一起執行
const N=180,K=4,{hash,mix,css}=HD,BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const F='"Cubic11"';
// 向量圖 → 180×180 像素：縮小、限制色數；dither＝背景用網點；outline＝角色外框
function px(draw,{lv=6,dither=0,outline=null}={}){const a=mk(N*K,N*K),g=a.getContext('2d');g.scale(K,K);draw(g,HD.on(g));const b=mk(N,N),x=b.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(a,0,0,N,N);const im=x.getImageData(0,0,N,N),d=im.data,on=new Uint8Array(N*N);
 for(let i=0;i<N*N;i++){const X=i%N,Y=i/N|0,o=i*4;if(d[o+3]<128){d[o+3]=0;continue}on[i]=1;d[o+3]=255;const t=dither?(BAY[(Y&3)*4+(X&3)]/16-.47)*dither:0;for(let c=0;c<3;c++){const q=Math.max(0,Math.min(1,d[o+c]/255*1.04-.01+t/lv));d[o+c]=Math.round(q*lv)/lv*255}}
 if(outline){const o2=HD.rgb(outline);for(let i=0;i<N*N;i++){if(on[i])continue;const X=i%N;if((X&&on[i-1])||(X<N-1&&on[i+1])||on[i-N]||on[i+N]){d[i*4]=o2[0];d[i*4+1]=o2[1];d[i*4+2]=o2[2];d[i*4+3]=255}}}
 x.putImageData(im,0,0);return b}
// 街機標題：粗黑框＋立體厚度＋金屬漸層＋斜切亮邊
function title(lines,cols,ext){const c=mk(N,N),x=c.getContext('2d'),im=x.createImageData(N,N),d=im.data,set=(X,Y,q)=>{if(X<0||Y<0||X>=N||Y>=N)return;const p=HD.rgb(q),o=(Y*N+X)*4;d[o]=p[0];d[o+1]=p[1];d[o+2]=p[2];d[o+3]=255};
 for(const[t,z,X0,Y0]of lines){const m=mk(N+40,z+8),g=m.getContext('2d',{willReadFrequently:true});g.font=`${z}px ${F}`;g.textBaseline='top';g.fillStyle='#fff';g.fillText(t,4,4);const w=m.width,h=m.height,q=g.getImageData(0,0,w,h).data,raw=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&q[(j*w+i)*4+3]>127,A=(i,j)=>raw(i,j)||raw(i-1,j),sk=j=>Math.round((h-j)*.14),P=[];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(A(i,j))P.push([i,j]);
  for(const[i,j]of P)for(let k=0;k<5;k++)for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(Math.abs(a)+Math.abs(b)<4)set(X0+i+sk(j)+a+(k>>1),Y0+j+b+k,'#12060e');
  for(const[i,j]of P)for(let k=4;k>0;k--)set(X0+i+sk(j)+(k>>1),Y0+j+k,k>2?ext[0]:ext[1]);
  for(const[i,j]of P){const v=(j-4)/z,n=cols.length-1,u=v*n,f=Math.floor(u),X=X0+i+sk(j),Y=Y0+j,dt=(BAY[(Y&3)*4+(X&3)]+.5)/16,col=cols[Math.max(0,Math.min(n,u-f>dt?f+1:f))];set(X,Y,!A(i,j-1)?'#ffffff':!A(i,j+1)?ext[1]:col)}}
 x.putImageData(im,0,0);return c}
const lin=(g,a,b,c,d,...cs)=>{const G=g.createLinearGradient(a,b,c,d);cs.forEach((q,i)=>G.addColorStop(i/(cs.length-1),css(q)));return G},rad=(g,x,y,r,...cs)=>{const G=g.createRadialGradient(x-r*.35,y-r*.4,r*.05,x,y,r);cs.forEach((q,i)=>G.addColorStop(i/(cs.length-1),css(q)));return G};
const O='#1a0a14',fill=(g,f,d,lw)=>{g.beginPath();d();if(lw){g.strokeStyle=O;g.lineWidth=lw*2;g.lineJoin='round';g.stroke()}g.fillStyle=f;g.fill()},line=(g,c,w,d)=>{g.beginPath();d();g.lineCap=g.lineJoin='round';g.strokeStyle=c;g.lineWidth=w;g.stroke()};
const burst=(g,x,y,A,B,n)=>{for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+.5)/n*6.283;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*260,y+Math.sin(a)*260);g.lineTo(x+Math.cos(b)*260,y+Math.sin(b)*260);g.fillStyle=i%1?A:B;g.fill()}};
const eye=(g,x,y,r,s,iris)=>{fill(g,'#fff',()=>{g.moveTo(x-s*r*1.15,y-r*.95);g.lineTo(x+s*r*1.1,y-r*.1);g.quadraticCurveTo(x+s*r*1.1,y+r,x,y+r);g.quadraticCurveTo(x-s*r*1.2,y+r*.9,x-s*r*1.15,y-r*.95)},1);fill(g,iris,()=>g.arc(x+s*r*.3,y+r*.25,r*.52,0,7));fill(g,O,()=>g.arc(x+s*r*.35,y+r*.28,r*.28,0,7));fill(g,'#fff',()=>g.arc(x+s*r*.12,y,r*.17,0,7));line(g,O,r*.55,()=>{g.moveTo(x-s*r*1.4,y-r*1.5);g.lineTo(x+s*r*1.3,y-r*.45)})};
const fist=(g,x,y,r,C)=>{fill(g,rad(g,x,y,r*1.2,...C),()=>g.arc(x,y,r,0,7),1);for(let i=0;i<3;i++)line(g,O,1,()=>{g.moveTo(x-r*.45+i*r*.45,y-r*.75);g.lineTo(x-r*.45+i*r*.45,y-r*.1)});fill(g,C[1],()=>g.roundRect(x-r*.75,y+r*.05,r*1.25,r*.46,r*.2),.8)};
const COV={
shake(){const bg=px(g=>{g.fillStyle=lin(g,0,0,0,N,'#3a1470','#b02c8c','#ff8a5c');g.fillRect(0,0,N,N);burst(g,96,118,'','rgba(255,214,110,.34)',18);g.fillStyle=lin(g,0,150,0,N,'#6a1c5c','#2a0c34');g.beginPath();g.ellipse(92,182,120,24,0,0,7);g.fill()},{lv:6,dither:1});
 const ch=px(g=>{const T=['#ffe6c4','#e0a868','#a86a34'];
  // 飛濺的奶茶
  for(const[a,l,w]of[[-2.5,40,8],[-2.05,52,9],[-1.2,50,9],[-.75,44,8],[-1.6,40,10]])fill(g,lin(g,60,20,130,90,'#fff0d4','#e8b878','#b87a40'),()=>{const x=100+Math.cos(a)*18,y=92+Math.sin(a)*6,X=100+Math.cos(a)*l*1.35,Y=90+Math.sin(a)*l;g.moveTo(x-w,y);g.quadraticCurveTo((x+X)/2-w*.7,(y+Y)/2,X-3,Y);g.arc(X,Y,3.4,2.6,.5);g.quadraticCurveTo((x+X)/2+w*.7,(y+Y)/2,x+w,y);g.closePath()},.6);
  // 手臂
  for(const s of[-1,1]){line(g,O,17,()=>{g.moveTo(100+s*27,128);g.quadraticCurveTo(100+s*56,140,100+s*55,112)});line(g,'#d8905a',14,()=>{g.moveTo(100+s*27,128);g.quadraticCurveTo(100+s*56,140,100+s*55,112)});line(g,'#ffc898',5,()=>{g.moveTo(100+s*30,125);g.quadraticCurveTo(100+s*52,134,100+s*52,112)});fill(g,'#e23c50',()=>g.roundRect(100+s*55-9,108,18,7,2),1);fist(g,100+s*55,98,12,['#fff0dc','#f0b07c','#b8683c'])}
  // 腳
  for(const s of[-1,1])fill(g,lin(g,0,164,0,178,'#ff7a6a','#b01c3c'),()=>g.ellipse(100+s*17,171,14,8,0,0,7),1);
  // 杯身
  const cup=()=>{g.moveTo(68,92);g.lineTo(132,92);g.lineTo(124,164);g.quadraticCurveTo(100,172,76,164);g.closePath()};fill(g,lin(g,68,0,132,0,'#c07838','#ffdcae','#f0bc80','#d08c4c','#8a4c20'),cup,1.4);g.save();g.beginPath();cup();g.clip();
  for(let i=0;i<30;i++){const x=78+hash(i,3)*46,y=148+hash(i,8)*20;fill(g,rad(g,x,y,5,'#b87a5c','#4a2018','#1c0a0c'),()=>g.arc(x,y,4.6,0,7))}g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.moveTo(74,96);g.lineTo(82,96);g.lineTo(86,160);g.lineTo(80,160);g.fill();g.restore();
  // 杯蓋、頭帶、吸管
  fill(g,lin(g,64,0,136,0,'#ffb0c4','#ffffff','#ff8aac','#c8305c'),()=>g.roundRect(64,84,72,11,4),1.2);fill(g,lin(g,68,0,132,0,'#ff5a6a','#e02040','#900c30'),()=>{g.moveTo(69,101);g.lineTo(131,101);g.lineTo(130,111);g.lineTo(70,111)},.8);fill(g,'#e02040',()=>{g.moveTo(131,102);g.quadraticCurveTo(146,96,156,104);g.quadraticCurveTo(146,104,131,109)},1);fill(g,'#ffe08a',()=>g.arc(100,106,5,0,7),1);
  eye(g,87,124,8,1,'#7a2c1c');eye(g,113,124,8,-1,'#7a2c1c');fill(g,'#5a0c1c',()=>{g.moveTo(88,137);g.quadraticCurveTo(100,141,113,136);g.quadraticCurveTo(108,152,98,151);g.quadraticCurveTo(90,150,88,137)},1);fill(g,'#fff',()=>{g.moveTo(90,138.5);g.quadraticCurveTo(100,141.5,111,137.6);g.lineTo(109,142);g.quadraticCurveTo(100,144,92,142)});fill(g,'#ff6a78',()=>g.ellipse(100,149,5,2.4,0,0,7));
  // 飛出的珍珠
  for(const[x,y,r]of[[30,84,7],[164,70,8],[150,44,5],[22,116,5],[172,140,6],[26,150,6]])fill(g,rad(g,x,y,r*1.1,'#e0a888','#5a2a20','#1c0a0c'),()=>g.arc(x,y,r,0,7),1)},{lv:7,outline:O});
 return[bg,ch,title([['珍奶',36,6,2],['搖搖杯',36,48,33]],['#fffbd0','#ffe060','#ffb020','#ff6a18','#e02c1c'],['#5a0c4c','#a01c5c'])]},
xiangqi(){const bg=px(g=>{g.fillStyle=lin(g,0,0,90,0,'#5a0c10','#ff5a28');g.fillRect(0,0,N,N);g.fillStyle=lin(g,90,0,N,0,'#38b4ff','#0c1c5c');g.beginPath();g.moveTo(104,0);g.lineTo(N,0);g.lineTo(N,N);g.lineTo(76,N);g.closePath();g.fill();for(let i=0;i<22;i++){const y=hash(i,2)*N,s=i%2;g.fillStyle=s?'rgba(255,220,120,.32)':'rgba(190,240,255,.32)';g.beginPath();g.moveTo(90,86);g.lineTo(s?-10:190,y-5);g.lineTo(s?-10:190,y+4);g.fill()}},{lv:6,dither:1});
 const G=(s,ch,C,iris,pl)=>px(g=>{g.save();g.translate(90,0);g.scale(s,1);const x=-46,y=88;
  // 披風、手臂
  fill(g,lin(g,0,70,0,170,C[1],C[2]),()=>{g.moveTo(x-20,86);g.quadraticCurveTo(x-50,120,x-46,176);g.lineTo(x+22,176);g.lineTo(x+18,90)},1.2);
  // 背後令旗
  for(const k of[0,1]){line(g,O,4,()=>{g.moveTo(x-14-k*10,96);g.lineTo(x-26-k*12,44+k*16)});line(g,'#ffd864',2,()=>{g.moveTo(x-14-k*10,96);g.lineTo(x-26-k*12,44+k*16)})}
  // 棋子身體
  fill(g,'#7a3c14',()=>g.ellipse(x,y+40,38,38,0,0,7),1.4);fill(g,rad(g,x,y+36,40,'#fff0c4','#f0b864','#c07830'),()=>g.ellipse(x,y+36,37,36,0,0,7));line(g,C[1],2.6,()=>g.ellipse(x,y+36,30,29.5,0,0,7));
  g.save();g.translate(x,y+38);g.scale(s,1);g.font=`36px ${F}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=C[1];g.fillText(ch,0,1);g.fillText(ch,1,1);g.restore();
  // 頭盔與臉
  fill(g,rad(g,x+4,y-10,24,'#ffe4c0','#f0a870','#a85c34'),()=>g.ellipse(x+4,y-9,20,19,0,0,7),1.2);fill(g,lin(g,x-20,0,x+28,0,C[2],C[0],C[1],C[2]),()=>{g.moveTo(x-20,y-8);g.bezierCurveTo(x-22,y-40,x+30,y-42,x+28,y-15);g.lineTo(x+4,y-19);g.lineTo(x-10,y-13);g.lineTo(x-10,y+5);g.lineTo(x-20,y+6)},1.2);fill(g,lin(g,0,y-26,0,y-14,'#fff6c0','#e8a828','#8a5010'),()=>{g.moveTo(x-12,y-14);g.quadraticCurveTo(x+6,y-24,x+30,y-15);g.lineTo(x+16,y-24);g.lineTo(x+9,y-38);g.lineTo(x+1,y-25)},1);
  fill(g,lin(g,0,y-70,0,y-32,pl[0],pl[1]),()=>{g.moveTo(x+4,y-34);g.quadraticCurveTo(x-2,y-64,x-38,y-58);g.quadraticCurveTo(x-24,y-54,x-28,y-46);g.quadraticCurveTo(x-10,y-50,x-4,y-34)},1.2);
  eye(g,x+3,y-7,5,1,iris);eye(g,x+17,y-7,4.6,-1,iris);
  fill(g,lin(g,0,y,0,y+24,'#4a2c2c','#160a10'),()=>{g.moveTo(x-6,y+1);g.quadraticCurveTo(x+9,y-3,x+23,y+1);g.quadraticCurveTo(x+22,y+16,x+10,y+24);g.quadraticCurveTo(x-4,y+16,x-6,y+1)},1);fill(g,'#fff',()=>g.roundRect(x+3,y+3,13,4.6,1.6),.8);line(g,O,.8,()=>{g.moveTo(x+9.5,y+3);g.lineTo(x+9.5,y+7)});
  // 往前揮的拳頭
  line(g,O,17,()=>{g.moveTo(x+24,y+36);g.lineTo(-9,y+10)});line(g,C[1],14,()=>{g.moveTo(x+24,y+36);g.lineTo(-9,y+10)});line(g,C[0],4.4,()=>{g.moveTo(x+24,y+32);g.lineTo(-13,y+8)});fill(g,'#f0b030',()=>g.arc(-13,y+13,8,0,7),1);fist(g,-6,y+7,9.5,['#fff0dc','#f0b07c','#a85c34']);g.restore()},{lv:7,outline:O});
 const sp=px(g=>{const st=(r,q,c)=>fill(g,c,()=>{for(let i=0;i<20;i++){const a=i/20*6.283+.1,l=i%2?r*.42:r*(.75+hash(i,q)*.45);g.lineTo(90+Math.cos(a)*l,92+Math.sin(a)*l)}g.closePath()});st(38,4,'#ff8a18');st(28,5,'#ffe040');st(17,6,'#ffffff')},{lv:7});
 return[bg,sp,G(1,'帥',['#ffb0a0','#d82020','#6a0c14'],'#a01c10',['#ff8060','#a01020']),G(-1,'將',['#b0c4e0','#2c3c6c','#0c1230'],'#1c50b0',['#80d8ff','#1c4cb0']),title([['象棋',46,36,2]],['#fffbd0','#ffe060','#ffb020','#ff6a18','#e02c1c'],['#3a0c14','#8a1c14'])]},
mosquito(){const bg=px(g=>{g.fillStyle=lin(g,0,0,0,N,'#0a0c38','#2c2478','#7c3c94');g.fillRect(0,0,N,N);fill(g,rad(g,100,86,66,'#fffbe0','#ffe898','#e0a850'),()=>g.arc(100,88,58,0,7));for(const[x,y,r]of[[70,66,9],[126,120,11],[134,72,6],[82,126,7]])fill(g,'rgba(190,130,60,.45)',()=>g.arc(x,y,r,0,7));for(let i=0;i<40;i++)fill(g,'#e8f0ff',()=>g.arc(hash(i,1)*N,hash(i,2)*110,.5+hash(i,3)*.7,0,7));
  g.fillStyle='#120a30';for(let i=0;i<9;i++){const x=i*22-8,h=20+hash(i,6)*26;g.fillRect(x,N-h,21,h);for(let k=0;k<6;k++)if(hash(i*7+k,3)>.45){g.fillStyle='#ffc850';g.fillRect(x+4+(k%2)*8,N-h+5+(k>>1)*9,4,5);g.fillStyle='#120a30'}}},{lv:6,dither:1});
 const ch=px(g=>{const cx=112,cy=98;
  // 翅膀
  for(const[a,l]of[[-2.72,64],[-2.25,56],[-.42,62],[-.88,54]]){g.save();g.translate(cx,cy-6);g.rotate(a);fill(g,lin(g,0,-14,0,14,'#f0ffff','#8ad0f8','#4c78d0'),()=>g.ellipse(l*.56,0,l*.52,12,0,0,7),1.2);for(const k of[-6,0,6])line(g,'#3c5cb0',1,()=>{g.moveTo(4,0);g.quadraticCurveTo(l*.5,k*1.6,l*.98,k*.6)});g.restore()}
  // 腳
  for(const s of[-1,1])for(const k of[0,1,2]){const p=()=>{g.moveTo(cx+s*10,cy+8+k*5);g.lineTo(cx+s*(34+k*3),cy-4+k*17);g.lineTo(cx+s*(44+k*2),cy+24+k*19)};line(g,O,5,p);line(g,k%2?'#8c64c8':'#6c48a8',2.6,p)}
  // 肚子（吸飽血）
  fill(g,rad(g,cx+2,cy+38,34,'#ffb0a0','#e82c3c','#7a0820'),()=>g.ellipse(cx+2,cy+38,19,32,-.12,0,7),1.4);for(const k of[0,1,2,3])line(g,'#4a0820',2.2,()=>{const y=cy+20+k*11,w=17-Math.abs(k-1)*2.6;g.moveTo(cx+2-w,y);g.quadraticCurveTo(cx+2,y+6,cx+2+w,y)});
  fill(g,rad(g,cx,cy+2,24,'#d8b8ff','#8450c8','#3a1870'),()=>g.ellipse(cx,cy+4,20,17,0,0,7),1.4);
  // 頭、口器
  const hx=cx-14,hy=cy-12;fill(g,lin(g,0,hy+6,0,hy+46,'#fff0b0','#c08828'),()=>{g.moveTo(hx-9,hy+8);g.lineTo(hx-36,hy+47);g.lineTo(hx+1,hy+14)},1.3);fill(g,rad(g,hx,hy,22,'#d8b8ff','#8450c8','#3a1870'),()=>g.ellipse(hx,hy,20,17,0,0,7),1.4);for(const s of[-1,1]){line(g,O,4,()=>{g.moveTo(hx+s*6,hy-14);g.quadraticCurveTo(hx+s*10,hy-30,hx+s*22,hy-28)});line(g,'#b48cf0',2,()=>{g.moveTo(hx+s*6,hy-14);g.quadraticCurveTo(hx+s*10,hy-30,hx+s*22,hy-28)});fill(g,rad(g,hx+s*9-1,hy-1,10,'#ffe0a0','#ff3c28','#8a0818'),()=>g.ellipse(hx+s*9-1,hy-1,8.4,8.8,0,0,7),1);fill(g,O,()=>g.ellipse(hx+s*7-2,hy+1,2,4,0,0,7));fill(g,'#fff',()=>g.arc(hx+s*9-4,hy-5,1.8,0,7));line(g,O,3.6,()=>{g.moveTo(hx+s*19,hy-13);g.lineTo(hx+s*3,hy-6)})}},{lv:7,outline:O});
 // 前景：電蚊拍
 const rk=px(g=>{g.save();g.translate(38,136);g.rotate(-.42);g.shadowBlur=0;fill(g,'rgba(120,240,255,.0)',()=>g.arc(0,0,1,0,7));line(g,O,9.4,()=>g.ellipse(0,0,25,31,0,0,7));line(g,'#ffcf30',6.4,()=>g.ellipse(0,0,25,31,0,0,7));line(g,'#fff6b0',1.8,()=>g.ellipse(-1,-1,25,31,0,2.6,4.8));for(let i=-20;i<21;i+=6.6){const a=31*Math.sqrt(1-(i/25)**2)-3;line(g,'#b8f4ff',1.3,()=>{g.moveTo(i,-a);g.lineTo(i,a)})}for(let j=-26;j<27;j+=6.6){const a=25*Math.sqrt(1-(j/31)**2)-3;line(g,'#58c0f0',1.3,()=>{g.moveTo(-a,j);g.lineTo(a,j)})}fill(g,lin(g,-6,0,6,0,'#ff8a70','#e02c30','#8a1020'),()=>g.roundRect(-6,33,12,40,3),1.2);g.restore();for(const q of[[[52,96],[62,104],[58,109],[72,116]],[[60,128],[70,130],[68,137],[82,138]],[[26,100],[20,92],[27,90],[20,80]]]){const p=()=>q.forEach(a=>g.lineTo(...a));line(g,'#1c58d0',5,p);line(g,'#ffffff',2.2,p)}},{lv:7,outline:O});
 return[bg,ch,rk,title([['半夜',36,6,2],['打蚊子',36,48,32]],['#ffffff','#c0f8ff','#58d0ff','#2c80f0','#3c3cc8'],['#1c0c4c','#3c1c8c'])]}};
