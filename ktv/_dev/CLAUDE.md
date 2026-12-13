# KTV 點歌王（ktv）
網址 https://jackycheung0408.github.io/playground/ktv/

## 檔案
- `core.js`：純邏輯——5 首自創歌（歌名／歌詞／旋律全原創）、譜面 `buildChart`、判定（完美 ±70ms、不錯 ±140ms）、計分、每日一首 `dailySong(台灣日期)`。
- `app.js`：canvas 包廂畫面、Web Audio 自產伴奏（鼓／貝斯／和弦／小聲導唱）、點擊判定、排行榜。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 ktv/_dev/tools/make-icons.py`。測試：`node ktv/_dev/test.mjs`。

## 玩法（使用者 2026-12-13 定）
- 字幕一字一字變色，圓圈到白框時點畫面任何地方；完美 100／不錯 50，連擊最多 ×2。
- 間奏與尾奏是「搖鈴時間」，跟拍點鈴（各 8 下）。亂點＝走音 -20、斷連擊。
- 排行榜：pg-board `ktv`，只有「今日點播」那首上榜（分數越高越好，滿分約 1.1 萬）。

## 規則
- 歌每句：字數＝節奏數＝旋律數，一句 ≤16 個八分音符；新歌一律自創，不可用真實歌曲。
- localStorage：`ktv.best`（今日最佳）、暱稱用全站 `pg.nick`。
