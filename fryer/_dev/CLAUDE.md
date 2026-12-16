# 鹽酥雞炸鍋（fryer）
網址 https://playgroundtw.com/fryer/

## 檔案
- `core.js`：純邏輯——6 種料（各自金黃秒數）、熟度 `grade(d)`、顏色 `color`、每日客人 `makeOrders(台灣日期)`、湊單 `pick`、算分 `scoreBag`。
- `app.js`：DOM 畫面（4 籃油鍋、瀝油盤、撒粉、裝袋）、排行榜。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 fryer/_dev/tools/make-icons.py`。
- 測試：`node fryer/_dev/test.mjs`。

## 玩法（使用者 2026-12-13 定：限時接單＋顏色計時條）
- 90 秒。雙榜（2026-12-14）：「開店（隨機客人）」隨機種子＝主榜 `fryer`；「今日客人」台灣日期當種子＝`submitDaily` 上 `fryer_d`。點料下鍋→計時條進黃色區（熟度 0.9~1.18）撈→瀝油 1.2 秒→撒粉→裝袋。
- 每塊：金黃 100、偏生／偏老 50、生／焦 -30；沒瀝乾 -20；粉對 +40 錯 -40；快送小費 ≤60；全完美連擊 +30×n。客人跑掉 -80。
- 排行榜：pg-board `fryer`，分數＝營收（0~30000）。localStorage `fr.best`。
- 2026-12-16 優化：接 pg-juice（音效／震動／全站靜音鈕；下鍋 pop、撈金黃 coin、裝袋得分 pop／float、扣分／客人跑掉 shake、收攤 win）、成品圖 `PGBoard.pics.fryer`、返回鈕 44px、小字 14px。
