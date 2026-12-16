# 刮刮樂老闆（scratch）
網址 https://playgroundtw.com/scratch/

## 檔案
- `core.js`：規則（彩券、客人、升級、經濟、每日種子），**不碰 DOM、localStorage、亂數函式**，測試直接拿來跑。
- `app.js`：畫面、刮票（銀漆 canvas＋碎屑＋刮擦聲＋震動）、存檔、排行榜。
- `index.html`：外殼與 CSS。`sw.js` 改了快取清單才把 `C` 加 1。
- 排行榜走 pg-board：自由挑戰＝主榜 `scratch`、今日挑戰＝小榜 `scratch_d`（0–300000、越高越好）。`_dev/supabase/sc_daily.sql` 已停用，不要套。
- 測試：`node scratch/_dev/test.mjs`（票面判讀、每日可重現、進貨規則、機器人 200 天挑戰分數在 SQL 上限內、無限經營升級速度）。
- `_dev/preview.html`：本機 Browser 預覽用（把 core.js／app.js 內嵌），不進 git。
- 圖示：`python3 scratch/_dev/tools/make-icons.py`。

## 玩法（使用者 2026-12-13 定）
- 刮為主、經營輕量。開店前進貨（每包 10 張、進價 8 折、貨架格數有限）與升級；營業時客人照預算買，多數要「老闆幫我刮」。
- 手速：平均每張 ≤ 5.5 秒（冷氣 7 秒）→ 小費 ×1.5、人氣 +1。客人中獎包紅包（幫刮 5%、自己刮 2.5%，上限 5000／2500）。
- 開一間店：無限經營、自動存檔（`sc.save`），每位客人結帳後存。
- **雙榜**（2026-12-14）：「自由挑戰」（主按鈕，`mode:"run"`、隨機種子、存 `sc.run`）7 天後總資產送 `PGBoard.submit('scratch', 分數, 元素, {sold, wins, best})` 上主榜；「今日挑戰」（種子 `scratch-台灣日期`）送 `PGBoard.submitDaily('scratch', …)` 上小榜 `scratch_d`。總資產＝現金＋庫存進價＋升級花費一半。「開一間店」無限經營不上榜。🏆 開 `PGBoard.open('scratch')`；舊自畫榜與 `sc_submit／sc_board／sc_report` 已刪（`sc_daily.sql` 只剩歷史）。
- 彩券名稱、獎項全部自創（不可用台灣彩券真實商品名，測試會擋）。全部是遊戲幣。

## 規則
- localStorage：`sc.save`、`sc.run`、`sc.rbest`、`sc.daily`、`sc.dbest`、`sc.set`、`sc.seen`；暱稱／裝置共用 `pg.nick`／`pg.dev`。
- 改經濟或計分要一起看 SQL 的 `sc_sane` 與上限 300000，測試會抓。
- 手感（2026-12-16）：音效／震動走 `pg-juice.js`（舊 `sc.set.snd=false` 啟動時轉成 `pg.mute`；刮擦聲仍是自己的 noise＋濾波，但受 `PGJuice.muted` 管）；收入增加時現金跳動飄字、中獎印章彈跳、槓龜晃動；結算成品圖 `PGBoard.pics.scratch／scratch_d`；按鈕 ≥44px、內文 ≥14px。
