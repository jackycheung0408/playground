# 重力迷宮（tiltmaze）
網址 https://playgroundtw.com/tiltmaze/

## 檔案
- `core.js`：純邏輯——迷宮產生 `gen`（DFS＋打通部分牆，再放門／開關、移動平台、洞、彈簧、磁鐵，每放一個都確認還走得到）、`level(i)`／`daily(台灣日期)`、物理 `step`（單位：格）。
- `app.js`：canvas 畫面、陀螺儀（iOS 按開始時要授權，沒陀螺儀 1.5 秒後自動改拖曳）、拖曳、方向鍵、排行榜。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 tiltmaze/_dev/tools/make-icons.py`。
- 測試：`node tiltmaze/_dev/test.mjs`（含機器人沿最短路實際滾完 12 關＋每日關）。

## 玩法（使用者 2026-12-13 定：闖關＋每日一關計時）
- 格子：# 牆、O 洞（掉了回起點、時間照算）、J 彈簧（彈飛，速度至少 9）、M 磁鐵（2.6 格內吸）、K 開關開同色 D 門、~ 軌道（平台兩端停 0.9 秒，沒平台會掉）。
- 12 關固定種子；每日一關 seed＝hashStr('tm'+日期)。
- **限時連解（主按鈕，2026-12-14 定）**：4 分鐘（`RUSH_T`）內滾到幾個終點＝分數；跳過扣 20 秒（`RUSH_SKIP`）。第 n 題用 `LEVELS[min(11,n)]` 的設定＋隨機種子（`rush(n, seed)`），`solve` 走得到且 `autoplay` 機器人 120 秒內實滾到終點才出題，否則換種子。
- 排行榜：主榜 pg-board `tiltmaze`＝連解題數（1~200，越多越好，0 題不送）；小榜 `tiltmaze_d`＝每日一關毫秒（2000~900000，越少越好，`submitDaily`）。localStorage `tm.rush`（連解最佳）。localStorage `tm.prog`（各關最佳、解鎖）、`tm.daily`、`tm.mode`。
- 優化（2026-12-16）：音效／震動／靜音走 `PGJuice`（原本沒靜音，新增全站 pg.mute 鈕：選單底與遊戲上方列）；掉洞晃動、連解 +1 飄字、結算 win 音；`PGBoard.pics.tiltmaze` 成品圖（標題＋最後畫面＋成績）；回 Playground、按鈕 ≥44px。
- **轉向與畫面（2026-12-28 使用者定）**：手機沒鎖方向時，畫面不可跟著轉。開局記住 `a0`（當時的 `screen.orientation.angle`），之後系統轉了就由 `place()` 把 `#stage` 反向轉回來；結算與選單照系統方向。Android 另外試全螢幕鎖方向，iPhone 不支援。傾斜用重力向量（`gravity`／`relTilt`，手機座標，和螢幕方向無關）；拖曳用 `toFrame` 換算。
- 畫面是原生解析度向量圖（2026-12-28 使用者定：遊戲裡不要低解析像素；`../pg-hd.js` 只用顏色工具）：`buildBoard` 整張先算好（1–4 關木盒、5–8 石廟、9–12 與今日挑戰霓虹），機關 `sprite`、鋼珠 `steel`、影子每格疊上去；`c`＝一格幾個實體像素；迷宮盒會跟著傾斜（CSS perspective）。
