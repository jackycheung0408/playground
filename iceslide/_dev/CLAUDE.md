# 滑冰撞牆（iceslide）
網址 https://playgroundtw.com/iceslide/

## 檔案
- `core.js`：規則（`step` 一次滑到撞牆）、`solve`（BFS 最少步數，狀態＝位置×已吃星星×碎掉的薄冰）、產生器 `generate`、每日一題 `daily(台灣日期)`、`stars`。瀏覽器與 node 共用。
- `levels.js`：**由 `_dev/tools/gen.js` 產生**（36 關），別手改。重產：`node iceslide/_dev/tools/gen.js`（不到 1 秒）。
- `app.js`：畫面（canvas）、滑動／方向鍵／鍵盤、悔一步、進度、排行榜。`sw.js` 改快取清單才把 `C` 加 1。圖示 `python3 iceslide/_dev/tools/make-icons.py`。
- 測試：`node iceslide/_dev/test.mjs`（每關 BFS 重算 par、解可重播；規則單元；20 天每日一題可重現有解）。

## 玩法（使用者 2026-12-14 定：混合兩種目標、加 3 種特殊格、最少步數三星）
- 格子：牆／石頭、冰、雪地 `_`（滑上就停）、傳送門 `A/B`（方向不變）、薄冰 `~`（離開就碎成水，滑進水＝掉下去，可悔一步）。
- 有旗子＝滑進出口（滑過就算）；沒旗子＝吃完所有星星。
- 關卡分段：出口 12、星星 5、雪地 4、傳送門 4、薄冰 4、星星＋機關 4、大師 3。產生器要求特殊格「拿掉後最少步數會變」才收。
- 三星：步數 ≤ par；2 星 ≤ par+2；其他 1 星。
- **限時連解（首頁主按鈕，2026-12-14）**：4 分鐘內過幾題＝分數；跳過扣 20 秒。`core.js` 的 `runSpec(k)`／`runLevel(k, seed)`：場地 7×9 長到 10×12、最少步數下限 3 → 12（第 10 題封頂）、8 種配方輪替（出口／星星／雪地／傳送門／薄冰混搭）；產生器本來就以 BFS 篩選，生出來再 BFS 重算一次，生不出就放寬下限重生。最佳題數存 `is.runBest`。
- 每日一題：`hashStr('ice'+日期)` 當種子，四種配方輪替，par 9–16。
- 排行榜（雙榜）：主榜 pg-board `iceslide`＝限時連解題數（越多越好，0 題送 null）；小榜 `iceslide_d`＝每日一題步數（越少越好，1–200，`PGBoard.submitDaily`）。
- localStorage：`is.prog`（各關最佳步數）、`is.daily`。

## 2026-12-15 優化（手感＋連解加秒＋成品圖）
- 接 `../pg-juice.js`：滑行音、撞牆咚＋震動＋企鵝壓扁回彈、冰屑粒子、吃星星 coin＋爆星、過關 win、掉水 bad；右上靜音鈕 `PGJuice.muteButton()`。
- 限時連解：用最少步數（≤ par）過一題加 10 秒（`RUN.perfect`／`RUN.bonus`），結算顯示。
- 成品圖 `PGBoard.pics.iceslide`（app.js `pic()`）：題數、最少步數題數、跳過數＋最後一題冰面（`snap()` 截 canvas）。分享鈕由 pg-board 共用，不自己做。
- 開始畫面：36 關收進「關卡模式」`<details>`；回首頁連結「← 回 Playground」只在開始畫面顯示（`body.ing` 時隱藏）。
