# 五子棋（gomoku）
網址 https://jackycheung0408.github.io/playground/gomoku/

## 檔案
- `core.js`：規則與 AI（Node／Worker 共用）。棋型表 `SHAPE`（一條線 ±4 格 3^8 種 → 眠二…五連）、`ptScore` 點評分、`winLine`（禁手時黑長連不算、白長連算）、`forbidKind`（黑三三／四四／長連；三三只算「真活三」，遞迴 2 層）。
- AI `think(board, side, {level, renju})`：先成五→擋五→活四→VCF（連續衝四）→α-β 迭代加深（Zobrist 置換表、候選前 K 點、對方要成活四時只看擋點與衝四）。難度：簡單 深 1＋45% 隨手、普通 深 4／0.9 秒＋6% 隨手、困難 深 ≤12／2 秒＋VCF 16 層。
- `worker.js`：在 Web Worker 思考；悔棋或回選單會 terminate 重開。
- `app.js`：設定（對手、難度、執黑白、禁手）存 `gomoku.cfg`；對局存 `gomoku.save` 可繼續；戰績 `gomoku.stats`。預設「點兩下」落子（第一下預覽），可切成點一下。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 gomoku/_dev/tools/make-icons.py`。
- 測試：`node gomoku/_dev/test.mjs`（約 30 秒，困難要全勝簡單、贏普通）。

## 玩法（使用者 2026-12-14 定）
- 禁手預設關，可開；執黑／執白可選；無限悔棋但用過就不上榜。木紋棋盤＋有光澤的石子。
- 排行榜：pg-board `gomoku`＝打贏「困難」時自己下的手數（執黑執白都算），越少越好（5~113）。pg_games 列：`('gomoku', 5, 113, true, 30)`。
