# 數獨變體（sudoku）
`core.js` 純邏輯：種子產生終盤→變體約束（killer 籠子蓋滿全盤、arrow 圓圈＝箭身和）→亂序挖洞，每挖一格用解數計數（節點上限 6000，超過當作不唯一）確認唯一解。`app.js` 畫面（DOM 格子＋SVG 疊籠子／箭頭）。
- 難度＝提示數下限：`TARGET`（classic 40/31/0、killer 24/12/4、arrow 34/26/18）。殺手難約 1 秒出題。
- 每日一題：種子 `day-日期`（台灣時間），變體依日期輪替 classic→killer→arrow，難度中。存檔 `sdk.save`，只算當天第一次完成。
- 排行榜 pg-board `sudoku`：送秒數（越少越好），pg_games `('sudoku', 30, 36000, true, 10)` 待套用。
- 測試：`node sudoku/_dev/test.mjs`。圖示：`python3 sudoku/_dev/tools/make-icons.py`。測試掛鉤 `window.__sdk`。
