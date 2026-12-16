# 蛇的進化（snakeevo）
貪吃蛇＋突變構築爬塔。`core.js` 純邏輯（15×21 格、種子地圖、敵蛇 AI、8 種突變），`app.js` 畫面＋全螢幕滑動。
- 每層吃滿 5+層數 開出口；每層通過三選一突變（吃越多的顏色那色突變越常出）；第 5、10… 層王蛇，打倒才開門。
- 排行榜 pg-board `snakeevo`：只送「今日之塔」（種子 day-日期），分數＝層數×100000＋min(分數,99999)。
- 測試：`node snakeevo/_dev/test.mjs`（BFS 機器人爬塔、穿牆／硬頭／毒鱗／分身／尾牆）。圖示：`python3 snakeevo/_dev/tools/make-icons.py`。
- 雙榜（2026-12-14）：「自由爬塔」上主榜 `snakeevo`（主按鈕）；「今日之塔」上小榜 `snakeevo_d`。
- 優化（2026-12-16）：音效／震動／靜音走 `PGJuice`（原本沒靜音，新增全站 pg.mute 鈕固定在右上、暫停鈕左邊）；連擊／擊倒 pop＋飄字、被咬／死亡晃動、王蛇與三選一 win 音；`PGBoard.pics.snakeevo` 成品圖（標題＋最後盤面＋層數分數）；按鈕 ≥44px、小字 ≥14px。
