# 鑼鼓打妖（drumfight）
網址 https://playgroundtw.com/drumfight/

## 檔案
- `core.js`：純邏輯——譜面（8 格一小節：T 打／S 閃／H 蓄兩拍）、7 層路線圖 `makeMap(seed)`、妖怪、9 種符咒、`Battle`（逐小節產譜、扣血、連擊）、計分、每日種子。
- `app.js`：canvas 戰鬥、Web Audio 自製鑼鼓（大鼓／小鼓／鑼／鈸／木魚，原創節奏）、觸控（點／滑 26px／按住）、路線與符咒畫面。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 drumfight/_dev/tools/make-icons.py`。測試：`node drumfight/_dev/test.mjs`。

## 玩法（使用者 2026-12-13 定：路線圖選關＋撿符咒；點、滑、長按三種）
- 判定：完美 ±60ms、不錯 ±120ms，蓄力放開 ±160ms。打 10、蓄 26 傷害，連擊加成最多 ×1.5（連綿符再提高）。
- 沒閃掉扣妖怪攻擊力；沒打到 -3；亂打斷連擊。
- 7 層：第 1 層小妖、中間自選（小妖／精英／歇腳補 35%／求符）、第 7 層萬年鼓魔（半血後加速）。戰後三選一符咒。
- 「今日廟會」每日同一張地圖上榜（pg-board `drumfight`，越高越好，全中約 1.5 萬，上限 3 萬）；「自由遶境」隨機不上榜。
- localStorage：`drumfight.best`（今日最佳）、暱稱用全站 `pg.nick`。
- 雙榜（2026-12-14）：「自由遶境」隨機路線上主榜 pg-board `drumfight`（主按鈕）；「今日廟會」上小榜 `drumfight_d`。
- 難度（2026-12-15）：自由遶境可選 慢／標準／快（bpm ×0.85／1／1.15，分數 ×0.8／1／1.25，存 `drumfight.spd`）；今日廟會固定標準。成品圖 `PGBoard.pics.drumfight`＝遶境戰報（收服妖怪、符咒、分數）。
