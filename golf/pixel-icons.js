/* 糖果高爾夫像素圖：DOM 的 emoji 由 PGPix 換圖 */
(function(){
  const ART={
    '🏆':['yyyyyyyyy','yoyyyyyoy','yoyyyyyoy','.yyyyyyy.','..yyyyy..','...yyy...','...ooo...','..ooooo..','.nnnnnnn.'],
    '🍱':['kkkkkkkkk','krrrkgggk','krrrkgggk','kkkkkkkkk','kyyykwwwk','kyyykwwwk','kkkkkkkkk'],
    '🤖':['....r....','....k....','.kkkkkkk.','ksssssssk'.slice(0,9),'kcckkkcck','ksssssssk','kskkkkksk','.kkkkkkk.'],
    '🐻':['nn.....nn','nttn.nttn','.nnnnnnn.','nnknnnknn','nnnttnnnn','nnttkttnn','.nnttnnn.','..nnnnn..'],
    '👧':['..hhhhh..','.hhhhhhh.','hhsssssshh'.slice(0,9),'hsksssksh','hssssssh.','h.ssrss.h','..ppppp..','.ppppppp.'],
    '⛳':['.....rrr.','.....rrrr','.....rrr.','.....w...','.....w...','.....w...','.ggggwggg','gggggggggg'.slice(0,9)]
  };
  if(window.PGPix)PGPix.add(ART);else addEventListener('DOMContentLoaded',()=>window.PGPix&&PGPix.add(ART));
})();
