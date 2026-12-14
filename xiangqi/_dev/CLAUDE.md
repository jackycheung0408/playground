# 象棋（xiangqi）
網址 https://jackycheung0408.github.io/playground/xiangqi/

## 檔案
- `core.js`：規則＋AI（瀏覽器／Worker／node 共用，`XQ`）。棋盤 sq=r*9+c，r=0 黑方底線；正＝紅、負＝黑；著法 from<<8|to。
  - 規則：照面、蹩馬腿、塞象眼、相不過河、兵過河橫走、不能送將；無子可動（將死／困斃）判負；同局面三次：一方每步都將軍＝長將判負，否則和；120 步沒吃子和；雙方都沒車馬炮兵和。
  - AI：negamax alpha-beta＋PVS＋置換表（Zobrist）＋空著裁剪＋LMR＋將軍延伸＋吃子靜態搜尋；評估＝子力＋位置分（增量）。搜尋中重複局面當和。
  - 難度 `LEVELS`：新手 2 層＋±160 雜訊、中手 3 層＋±25、高手 1.2 秒、大師 3 秒（迭代加深）。
- `worker.js`：AI 在 Web Worker 跑，不行時退回主執行緒。
- `app.js`：畫面（canvas 木紋棋盤）。對電腦／雙人同機（可每步自動翻轉）；悔棋、提示、翻轉、認輸；存 `xiangqi.save` 可繼續。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 xiangqi/_dev/tools/make-icons.py`。
- 測試：`node xiangqi/_dev/test.mjs`（perft 44/1920/79666、各規則、長將、高手打贏新手）。

## 玩法（使用者 2026-12-14 定）
- 傳統木紋圓子；4 種難度（多一個大師）；有雙人同機；長將＝連續將軍造成同局面重複 3 次判負。
- 排行榜：pg-board `xiangqi`＝不用悔棋／提示打贏大師的手數，越少越好（3~500）。pg_games SQL 待套用。
