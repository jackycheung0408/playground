# 電路連線（circuit）
網址 https://jackycheung0408.github.io/playground/circuit/

## 檔案
- `core.js`：格子（e 空／w 電線／s 電源／b 燈泡／x 跨線橋／g 邏輯閘）、`evaluate`（union-find 算網路，閘反覆迭代到穩定；紅藍同網＝短路）、`gen`（程式出題）、32 關 `SPECS`、每日 `DAILY`。
- 關卡**不存檔**，載入時用固定種子 `gen(SPECS[i], 1000+i*37)` 產生；改 `gen` 或 `SPECS` 會讓關卡變 → 跑測試確認。
- `app.js`：畫面、點格順時針轉 90°、進度、排行榜。`sw.js` 改快取清單才把 `C` 加 1。圖示 `python3 circuit/_dev/tools/make-icons.py`。
- 測試：`node circuit/_dev/test.mjs`（每關＋60 天每日題：解答全亮、打亂後不亮、par＝轉到解答的步數；規則單元測試）。

## 出題方式
電源放好 → 閘的輸入先用 Dijkstra（隨機權重）接到電源網 → 燈泡一顆顆接到所屬網（可走跨線橋：只穿過別網的直線格）→ NOT 的輸入線先接到紅網再整條變「自由格」→ 誘餌雜線 → 自由格逐格放回、只挑讓解答仍全亮的方向 → 打亂。par＝每格從打亂方向轉到解答方向的點擊數總和（玩家可能找到別解更少步）。

## 玩法（使用者 2026-12-14 定：旋轉為主；邏輯閘＋雙色電源；排行榜比步數）
- 燈泡要接到同色電、且網路裡不能有另一色。閘的輸入不分顏色，輸出顏色看閘框。
- 三星：步數 ≤ par；2 星 ≤ par×1.5。
- 每日一題：`hashStr('cc'+台灣日期)` 選 DAILY 範本＋種子。排行榜 pg-board `circuit`，分數＝步數（1~999，越少越好）。
- localStorage：`cc.prog`、`cc.daily`。
