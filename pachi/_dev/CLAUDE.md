# 夜市彈珠台（pachi）
網址 https://playgroundtw.com/pachi/ ；測試：`node pachi/_dev/test.mjs`（約 2 秒）

- 2026-12-28 整款重做（使用者：要跟一般彈珠台一樣好玩，原本看不懂想表達什麼）：釘子台改成**左右撥桿的彈珠台**，三顆珠子，唯一目標「點亮兩邊 6 個燈籠 → 三珠齊發、分數 ×2」。玩法說明只留三條，不要再加規則。
- `core.js`：純邏輯，世界 360×660，每秒 240 步。`makeBoard(seed)` 固定牆面＋四種包子排法、可左右翻、釘子隨機；`press` 撥桿、`launch` 發射（再輕也上得去）、`step` 推進。計分在 `PT`。
- 防挫折：發射後 10 秒內掉了免費再來（`save`）、兩邊的溝每顆珠子各救一次（`kick`）、珠子卡住會自動輕推。同時最多 3 顆珠子（不封頂機器人會打不完）。
- 分數上限 20000 要和 `pg_scores.sql` 的 pachi／pachi_d 一致；熟手機器人平均約 4000。
- `app.js`：原生解析度平滑繪製（`../pg-hd.js`；座標單位＝檯面的一半，2026-12-28 使用者定：遊戲裡不要低解析像素）、多指操作（左半邊＝左桿、右半邊＝右桿）、鍵盤 ←→／Z／空白鍵、分享圖 `PGBoard.pics.pachi`。
- localStorage：`pc.best3`、`pc.dbest3`（玩法不同，不沿用舊的 `pc.best`）、`pc.how`。排行榜代號沿用 `pachi`（自由模式）、`pachi_d`（今日挑戰，種子 `pachi-台灣日期`）。
- 改 core.js／app.js 要把 index.html 和 sw.js 的 `?v=` 一起加 1。
