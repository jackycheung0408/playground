# 檳榔攤包葉（betel）
網址 https://playgroundtw.com/betel/

## 檔案
- `core.js`：純邏輯——每晚客人 `makeNight(台灣日期)`（熟客第一次講清楚，之後 `code` 只說老樣子）、狀態機 `newGame/tick/seat/act/serve`、批次耗時 `cost`。
- `app.js`：畫面（排隊、3 塊砧板、拿料/抹灰/包葉/倒掉）、排行榜。操作用 pointerdown（畫面每幀重畫，用 click 會吃不到）。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 betel/_dev/tools/make-icons.py`。
- 測試：`node betel/_dev/test.mjs`（含記住暗號 vs 亂猜的機器人）。

## 玩法（使用者 2026-12-13 定：多單排程＋每日一晚排行）
- 3 分鐘，3 塊砧板；動作耗「手」的時間＝固定準備＋每顆，同一步多選一起做比較省。順序：拿 n 顆 →（紅灰/白灰）→（包葉）→ 出貨；包完不能再抹灰。菁仔＝不抹不包。
- 分數：顆數×15＋30＋快送小費 ≤30＋暗號單 +50；包錯 −40、跑掉 −30。
- 題材：只包不吃，標題頁和結算有健康提醒，不美化嚼檳榔。
- 排行榜（雙榜 2026-12-14）：「開攤（隨機客人）」隨機種子＝主榜 `betel`（0~30000）；「今晚客人」日期種子＝`submitDaily` 上 `betel_d`。localStorage `bt.best`。
- 2026-12-16 優化：接 pg-juice（音效／震動／全站靜音鈕；出貨 coin＋pop／float、錯誤 shake、收攤 win）、成品圖 `PGBoard.pics.betel`、返回鈕 44px、小字 14px。
