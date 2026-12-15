# 數獨變體（sudoku）
`core.js` 純邏輯：種子產生終盤→變體約束（killer 籠子蓋滿全盤、arrow 圓圈＝箭身和）→亂序挖洞，每挖一格用解數計數（節點上限 6000，超過當作不唯一）確認唯一解。`app.js` 畫面（DOM 格子＋SVG 疊籠子／箭頭）。
- 難度＝提示數下限：`TARGET`（classic 40/31/0、killer 24/12/4、arrow 34/26/18）。殺手難約 1 秒出題。
- 每日一題：種子 `day-日期`（台灣時間），變體依日期輪替 classic→killer→arrow，難度中。存檔 `sdk.save`，只算當天第一次完成。
- **限時連解（首頁主按鈕，2026-12-14）**：10 分鐘內解出幾題＝分數；跳過扣 60 秒（換同難度新題）。`core.js` 的 `runSpec(k)`／`generateRun(k, seed)`：前 3 題一般數獨，之後一般→殺手→箭頭輪替，提示數下限從 46/30/38 線性降到 28/10/20（第 12 題封頂）；挖洞時逐格驗唯一解，生成後再用不設節點上限的解數器驗一次，不唯一就換種子重生。連解不存 `sdk.save`，最佳題數存 `sdk.runBest`。
- 排行榜（雙榜）：主榜 pg-board `sudoku`＝限時連解題數（越多越好，0 題送 null）；小榜 `sudoku_d`＝原每日一題秒數（越少越好，`PGBoard.submitDaily`）。
- 測試：`node sudoku/_dev/test.mjs`。圖示：`python3 sudoku/_dev/tools/make-icons.py`。測試掛鉤 `window.__sdk`。
- **手感／玩法優化（2026-12-15）**：接 `../pg-juice.js`（填數 put、填錯 bad＋格子晃、完成一行/列/宮整排閃黃＋good、解完 win＋全盤波浪閃、頂列靜音鈕）。連解：一題 90 秒內解完 +15 秒（`FAST_SEC`／`FAST_BONUS`，計時旁飄「+15s」），剩 60 秒計時變紅閃、最後 10 秒滴答；題間停 0.55 秒。工具列加「⚡自動筆記」（依目前盤面填所有空格候選數，可悔棋）。選單「錯 3 次就輸」（`sdk.strike`，只限自選難度，頂列顯示愛心）。結算畫成績圖（canvas `#winPic`：盤面＋時間/題數），「📷 曬成績圖」用 Web Share 分享檔案，不支援就下載。
