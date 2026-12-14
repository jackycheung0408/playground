# 今日便當（bento）

> 正本在 playground repo 的 `bento/`；網址 https://playgroundtw.com/bento/

## 檔案
- `bento/index.html`：畫面、拖曳／旋轉、計時、提示、排行榜、分享（音效用 WebAudio 合成）。
- `bento/core.js`：出題、計分、分享文字。瀏覽器（`window.Bento`）和測試（`require`）共用，**純邏輯不碰 DOM**。
- `bento/sw.js`：離線用。自己的檔案網路優先、字型先用快取、排行榜不快取。改了快取清單才把 `C` 加 1。
- `bento/manifest.webmanifest`、圖示（`_dev/tools/make-icons.py` 產生）。
- `_dev/supabase/bento_daily.sql`：每日排行榜（Supabase 專案 `gerqdagicybtyilihvvm`，與其他遊戲共用）。套用要先問使用者。
- 測試：`node bento/_dev/test.mjs`（push 前 hook 會跑）。

## 規則
- 玩法：把配菜（2～5 格的形狀）拖進便當格，點一下轉 90°、不能翻面；梅子格固定。塞滿就完成（任何塞法都算，不必和解答一樣）。
- 出題 `generate(seed, level)`：先放梅子，再從最難填的空格長出菜塊 → 保證有解。**改出題邏輯會讓同一天的題目變掉**，上線後別改（要改就從隔天生效）。
- 每日題以**台灣時間**午夜換：`dayKey()` 用 UTC+8，SQL 用 `bento_today()`。種子 `hashStr('bento-'+日期)`；難度看星期（`LEVELS`，一最簡單、日最難）；#編號從 2026-12-09 = #1 起算。
- 計分 `scoreOf(sec,hints)`：1000＋max(0, 2000−秒×10)−提示×300，最少 100。**改公式要一起改 SQL 的 `bento_sane`**，測試會抓。
- 每日題只算第一次：前端存進度（含計時，畫面看不到時暫停）；伺服器每台裝置每天只收第一筆（`bento_submit` 回 `first`／`kept`）。
- 提示：把一道菜放到解答位置並鎖住（會把擋路的菜退回下面），扣 300 分。
- 分享文字只放「放菜順序」emoji（提示的放 💡），不洩漏解答位置。
- 雙榜（2026-12-14）：首頁主按鈕「🎲 隨機一盒」（mode `free`，難度＝`PRACTICE.hard`、隨機種子、同 `scoreOf`）送 `PGBoard.submit('bento', 分數, #rBoardAt, {sec,hints})`＝主榜；今日便當送 `PGBoard.submitDaily('bento', …)`＝小榜 `bento_d`。練習（簡單／普通／困難）仍不計分。自己畫的榜已刪，「🏆 排行榜」用 `PGBoard.open('bento')`。
- 暱稱／裝置 id 用全站 `pg.nick`／`pg.dev`（舊 `bt.nick`／`bt.dev` 開頁時搬過去）。localStorage：`bt.d`（今日進度）、`bt.res`（今日成績）、`bt.snd`。
- 回覆用繁體中文，簡短。
