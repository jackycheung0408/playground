# 宣傳草稿（2026-12-15）

全部是草稿，由你自己改、自己發。一天發一個地方就好，同一篇不要複製到好幾個板。

## 先做這兩件（約 15 分鐘，只要做一次）

### 1. Google Search Console
1. 開 https://search.google.com/search-console ，用你的 Google 帳號登入，新增資源，選左邊的「**網域**」，填 `playgroundtw.com`。
2. 複製它給的 TXT（`google-site-verification=…`）。
3. Cloudflare → `playgroundtw.com` → DNS → Records → Add record：Type `TXT`、Name `@`、Content 貼上、Save。
4. 等 1–5 分鐘，回 Google 按「驗證」。這筆 TXT 之後不要刪。
5. 左邊「Sitemap」→ 填 `https://playgroundtw.com/sitemap.xml` → 提交。
6. 上方「網址審查」貼 `https://playgroundtw.com/` → 要求建立索引。再挑 3–5 款最想推的遊戲各做一次。

### 2. Bing Webmaster Tools
1. 開 https://www.bing.com/webmasters ，登入。
2. 選「**Import from Google Search Console**」，選 `playgroundtw.com`，不用再驗證一次。
3. 「Sitemaps」確認有 `https://playgroundtw.com/sitemap.xml`，沒有就手動送。

收錄通常要幾天到幾週，送審不保證排名。

## 發在哪、板規（2026-12-15 查）

| 地方 | 能不能發 | 注意 |
|---|---|---|
| PTT Mobile-game | **可以，先發這裡** | 板規歡迎個人分享自製遊戲：標題用 `[工商]`，內文要寫清楚作者是誰。發前看一下置底有沒有新版板規 |
| Threads | 可以 | 連結放第一則留言或貼文最後，附 10 秒遊玩錄影 |
| LINE 群組 | 熟人群組 | 一個群組只丟一次，用今日題比分最自然 |
| Dcard 遊戲版 | **先問板主** | 全站規定禁止商業廣告與推廣連結，多次違規會停權；沒查到遊戲版對自製遊戲的條文。首頁有贊助帳號，可能被當成推廣 |
| Dcard 閒聊 | 可以聊製作過程 | 內文先不放連結，有人問再貼 |
| PTT C_Chat | **沒申請不要發** | 板規 4-15：沒申請的廣告文水桶一個月以上。先寄站內信問板主，同意後再用下面的稿 |
| PTT WebGame | 沒確認 | 這次打不開這個板，先看板還在不在、有沒有置底板規 |

參考：[Mobile-game 板規](https://www.ptt.cc/bbs/Mobile-game/M.1631543403.A.606.html)、[C_Chat 板規](https://www.ptt.cc/bbs/C_Chat/M.1780992084.A.A31.html)、[Dcard 廣告規範](https://www.dcard.tw/f/announcement/p/234243656)

- 「回文會看」就真的回：發文後留 1 小時在線上。
- 被問是不是 AI 做的就照實說，例如：「有用 AI 幫忙寫程式，玩法題材我自己決定、自己測。」
- 不要用分身推文，不要請朋友洗推。

## PTT Mobile-game（`[工商]`）

**版本 A：題材**
> 標題：[工商] 自己做的台灣味網頁小遊戲，免下載免費
>
> 大家好，我是 Jacky，個人開發者，不是公司。
>
> 這陣子把一些台灣日常做成手機小遊戲，打開網頁就能玩，不用下載、不用註冊，沒有廣告也沒有抽卡。
>
> 推薦先玩這幾款：
> ・夜市撈撈樂：90 秒撈金魚，紙網會破
> https://playgroundtw.com/goldfish/
> ・半夜打蚊子：關燈聽聲音找蚊子
> https://playgroundtw.com/mosquito/
> ・廟會自走棋：夜市和廟會角色湊羈絆
> https://playgroundtw.com/autochess/
>
> 全部 80 款在 https://playgroundtw.com/
>
> 有全球排行榜，很多款每天有一題大家都一樣的今日題。
> 網站有自由贊助，不贊助也是全部都能玩。
> 哪款太難、哪裡卡住，直接推文跟我說，我會看。

**版本 B：策略玩家**
> 標題：[工商] 個人自製：塔防、爬塔、自走棋，瀏覽器直接玩
>
> 我是個人開發者 Jacky，分享三款一局比較長的：
>
> ・塔防迷宮：用塔擺出迷宮讓敵人繞路，無盡波次
> https://playgroundtw.com/towermaze/
> ・小吃爬塔：卡牌爬塔，主角是鹽酥雞師傅或珍奶店員
> https://playgroundtw.com/cardtower/
> ・廟會自走棋：18 個角色、6 種羈絆
> https://playgroundtw.com/autochess/
>
> 免費、免下載、沒廣告，網站只有自由贊助。
> 想請大家幫我看平衡：哪個組合太強？你撐到第幾波？

**版本 C：只推一款**
> 標題：[工商] 自製《人生模擬器》，隨機投胎活過一生
>
> 我是個人開發者 Jacky。按下出生，會隨機成為世界上某個嬰兒，也可以選台灣人生：聯考、當兵、北漂、買房。
>
> https://playgroundtw.com/life/
>
> 網頁直接玩，免費沒廣告，網站只有自由贊助。
> 玩完可以推文說你投胎到哪、活到幾歲。

## PTT C_Chat（板主同意後才發）

**版本 A**
> 標題：[閒聊] 把夜市和廟會做成自走棋會怎樣
>
> 先說這是我自己做的，已經問過板主。
> 角色是夜市攤販和廟會陣頭，湊同類有羈絆，三隻一樣的會升星。
> https://playgroundtw.com/autochess/
> 想問大家，台灣題材還有哪些角色適合當棋子？

**版本 B**
> 標題：[閒聊] 自製卡牌爬塔，主角是鹽酥雞師傅和珍奶店員
>
> 自己做的，已經問過板主。
> https://playgroundtw.com/cardtower/
> 每天有一張大家都一樣的地圖，可以比誰分數高。
> 還想加第三個職業，你覺得該是哪一攤？

## Dcard

**版本 A：閒聊，聊過程（內文不放連結）**
> 標題：我一個人做了 80 款台灣日常小遊戲，結果每天只有 20 個人玩
>
> 撈金魚、半夜打蚊子、追垃圾車、綁粽子、騎樓停機車……想到什麼就做什麼。
> 做完才發現，做遊戲比讓人知道它存在簡單多了。
> 最意外的是，最花時間的不一定最好玩，很小的反而會一直重玩。
> 想問大家，哪個台灣日常你覺得做成遊戲會很好笑？我真的會挑來做。

**版本 B：遊戲版（先問板主）**
> 標題：免下載的台灣味小遊戲，等公車可以玩一局
>
> 這是我自己做的，先講清楚。手機打開網頁就能玩，一局大多一兩分鐘。
> ・夜市撈撈樂 playgroundtw.com/goldfish/
> ・追垃圾車 playgroundtw.com/trash/
> ・騎樓停機車 playgroundtw.com/parking/
> 免費、沒廣告、不用註冊，網站只有自由贊助。
> 玩了哪款覺得怪怪的可以跟我說。

**版本 C：遊戲版，比今日題（先問板主）**
> 標題：今天的便當你幾分？
>
> 我做了一個把配菜塞進便當格的小遊戲，每天一盒，大家都同一盒，星期日最難。
> playgroundtw.com/bento/
> 我今天 ＿＿ 分，留言你的分數。

## Threads

**版本 A**
> 我一個人做了 80 款台灣日常小遊戲
>
> 撈金魚、打蚊子、追垃圾車、綁粽子、燒金紙
>
> 手機打開就能玩，不用下載
>
> 哪一款最像你的生活？
> playgroundtw.com

**版本 B（配錄影）**
> 半夜兩點，耳邊嗡嗡嗡
>
> 我把這件事做成遊戲了
> playgroundtw.com/mosquito/

**版本 C（許願）**
> 留一個台灣日常，我挑一個做成小遊戲
>
> 已經有的：追垃圾車、騎樓停機車、捷運擠車廂、補習班抄筆記
> playgroundtw.com

## LINE 群組

**版本 A：比分**
> 今天的便當我拿 ＿＿ 分，有人贏我嗎 😏
> https://playgroundtw.com/bento/

**版本 B：一起玩**
> 聚餐等上菜可以玩這個，一支手機傳著玩，抓臥底
> https://playgroundtw.com/undercover/

**版本 C：給長輩**
> 這個象棋免下載，可以跟電腦下
> https://playgroundtw.com/xiangqi/

## 怎麼看有沒有效

- GoatCounter（https://jacky-playground.goatcounter.com/）看來源網站和各遊戲人數。
- 事件 `share-遊戲代號`＝按了「分享成績」，`sharepic-遊戲代號`＝按了「成績圖」。
- 發文當天和隔天各記一次人數。哪個地方帶來的人多，下週就再去那裡發另一款。
