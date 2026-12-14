# 滑冰撞牆（iceslide）
網址 https://jackycheung0408.github.io/playground/iceslide/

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
- 每日一題：`hashStr('ice'+日期)` 當種子，四種配方輪替，par 9–16。排行榜 pg-board `iceslide`，分數＝步數（越少越好，1–200）。
- localStorage：`is.prog`（各關最佳步數）、`is.daily`。
