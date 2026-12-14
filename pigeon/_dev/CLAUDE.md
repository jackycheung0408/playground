# 鴿子餵食廣場（pigeon）
網址 https://playgroundtw.com/pigeon/

## 檔案
- `core.js`：純邏輯——9×11 格、`feed(pos,hun,cell)`：4 格內（曼哈頓）最近的「還餓」鴿子走過去吃、hun-1；一樣近＝打架都不吃；沒人看到＝浪費。`generate` 從目標圖形倒推打散（倒推時只檢查之後還會吃的鴿子），保證參考解可行。
- `app.js`：canvas、點格丟飼料、上一步／重來、12 關＋每日一題。測試鉤 `window.__pigeon`。
- `sw.js` 改快取清單把 `C` 加 1。圖示：`python3 pigeon/_dev/tools/make-icons.py`。
- 測試：`node pigeon/_dev/test.mjs`（12 關＋120 天每日題照參考解必過）。

## 玩法（使用者 2026-12-13 定：回合制、每日題飼料越少越好）
- **限時連解（首頁主按鈕，主榜）**：5 分鐘（`SPRINT_TIME`），`sprint(n,seed)` 隨機出題：倒推步數 4+n（上限 20），圖形每 4 題換更大一組；生成後 `verify` 照參考解模擬，失敗重生。飼料用完可上一步／重來／跳過（扣 20 秒）。結算 `PGBoard.submit('pigeon', 題數)`（0 題送 null）。localStorage `pigeon.sprint`。
- 排行榜：主榜 `pigeon`＝連解題數（越多越好）；小榜 `pigeon_d`＝原每日一題飼料數（越低越好，`submitDaily`）。
- 飼料上限＝參考解＋2（每日＋3）。localStorage `pigeon.lv`（已破關數）、`pigeon.d.<日期>`。
- 每日題（小榜 `pigeon_d`）：1~60，越低越好；失敗送 null。
