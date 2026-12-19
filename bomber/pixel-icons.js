/* 爆米花大亂鬥像素圖：道具圖（BMPIX，canvas 與 emoji 共用）＋補 PGPix 沒有的 emoji */
window.BMPIX={
  chili:['.....gg.','....gg..','...rrr..','..rrrr..','..rrRr..','.rrrR...','.rrR....','rr......'],
  corn:['.w.ww.w','wwwwwww','rwrwrwr','rwrwrwr','rwrwrwr','.rwrwr.'],
  slip:['..bbb....','.bbbbb...','.bbbbb...','.bbbbbb..','.bbbbbbb.','..bbbbbbb','...ttttt.'],
  shoe:['.....ppp.','....pppp.','...ppppp.','.pppwppp.','pppppppp.','wwwwwwwww'],
  boom:['y..y.y..y','.yyoyoyy.','..yooooy.','yyooryooy','..yooooy.','.yyoyoyy.','y..y.y..y'],
  shield:['bbbbbbb','bwbbbbB','bwbbbbB','bbbbbbB','.bbbbB.','..bbB..','...B...']
};
if(window.PGPix)PGPix.add({'🍿':BMPIX.corn,'🩴':BMPIX.slip,'👟':BMPIX.shoe,'💥':BMPIX.boom});
