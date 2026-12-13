# 刮刮樂老闆（scratch）
網址 https://jackycheung0408.github.io/playground/scratch/

## 檔案
- `core.js`：規則（彩券、客人、升級、經濟、每日種子），**不碰 DOM、localStorage、亂數函式**，測試直接拿來跑。
- `app.js`：畫面、刮票（銀漆 canvas＋碎屑＋刮擦聲＋震動）、存檔、排行榜。
- `index.html`：外殼與 CSS。`sw.js` 改了快取清單才把 `C` 加 1。
- `_dev/supabase/sc_daily.sql`：今日挑戰排行榜（`sc_submit`／`sc_board`／`sc_report`）。**套用要先問使用者。**
- 測試：`node scratch/_dev/test.mjs`（票面判讀、每日可重現、進貨規則、機器人 200 天挑戰分數在 SQL 上限內、無限經營升級速度）。
- `_dev/preview.html`：本機 Browser 預覽用（把 core.js／app.js 內嵌），不進 git。
- 圖示：`python3 scratch/_dev/tools/make-icons.py`。

## 玩法（使用者 2026-12-13 定）
- 刮為主、經營輕量。開店前進貨（每包 10 張、進價 8 折、貨架格數有限）與升級；營業時客人照預算買，多數要「老闆幫我刮」。
- 手速：平均每張 ≤ 5.5 秒（冷氣 7 秒）→ 小費 ×1.5、人氣 +1。客人中獎包紅包（幫刮 5%、自己刮 2.5%，上限 5000／2500）。
- 開一間店：無限經營、自動存檔（`sc.save`），每位客人結帳後存。
- 今日挑戰：種子 `scratch-台灣日期`，7 天後總資產（現金＋庫存進價＋升級花費一半）上排行榜。
- 彩券名稱、獎項全部自創（不可用台灣彩券真實商品名，測試會擋）。全部是遊戲幣。

## 規則
- localStorage：`sc.save`、`sc.daily`、`sc.dbest`、`sc.set`、`sc.seen`；暱稱／裝置共用 `pg.nick`／`pg.dev`。
- 改經濟或計分要一起看 SQL 的 `sc_sane` 與上限 300000，測試會抓。
