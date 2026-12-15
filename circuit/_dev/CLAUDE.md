# 電路連線（circuit）
網址 https://playgroundtw.com/circuit/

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
- **限時連解（首頁主按鈕，2026-12-14）**：5 分鐘內點亮幾題＝分數；跳過扣 20 秒。`core.js` 的 `runLevel(k, seed)`：第 k 題從 `SPECS[⌊1.5k⌋ … +3]` 隨機挑配方、隨機種子跑 `gen`（20 題後封頂在最後 4 關）；生成後用判定器驗「解答全亮、穩定、無短路、打亂後沒過」，不過就換種子重生。最佳題數存 `cc.runBest`。
- 每日一題：`hashStr('cc'+台灣日期)` 選 DAILY 範本＋種子。
- 排行榜（雙榜）：主榜 pg-board `circuit`＝限時連解題數（越多越好，0 題送 null）；小榜 `circuit_d`＝每日一題步數（1~999，越少越好，`PGBoard.submitDaily`）。
- localStorage：`cc.prog`、`cc.daily`。

## 手感與成品圖（2026-12-15 優化）
- 接共用 `../pg-juice.js`：轉格 tap、燈新亮 good＋pop、新短路 bad＋shake 棋盤、過關 win；右上 `PGJuice.muteButton()`。
- 通電的電線有流動的白色虛線（`draw` 裡 `lineDashOffset` 跟時間走）。
- 限時連解：步數 ≤ par 解完＝「完美」+10 秒，連續完美顯示連擊（`RUN.maxC` 記最長，結算顯示）。
- 成品圖：每次過關 `snap()` 存棋盤，結算設 `PGBoard.pics.circuit = () => card(...)`（連解＝最後一題＋題數；今日題＝步數）。分享鈕由 pg-board 共用，不另做。
- 遊戲中隱藏「← 回 Playground」（底下已有結束／選關）。
