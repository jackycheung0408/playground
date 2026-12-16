# 夜市套圈圈（ring）
網址 https://playgroundtw.com/ring/

## 檔案
- `ring/index.html`：整個遊戲。`<script id="core">` 是規則與物理，**不能碰 DOM 或 Math.random**；第二個 script 是畫面、聲音、操作。
- 改了 `sw.js` 快取清單才把 `C` 加 1。圖示由 `_dev/tools/make-icons.py` 產生。
- 測試：`node ring/_dev/test.mjs`（種子、同手勢同結果、每個獎品力道容許範圍、模擬真人命中率）。

## 規則
- 一局 10 圈；汽水 10、公仔 20、撲滿 40、大娃娃 80；一個 ×2 獎品（金色底座）；連中每次多 5 分。
- 物理固定 1/240 秒一步，**沒有亂數**：同樣力道和方向一定同樣結果。
- 力道＝放手前 80ms 的手指速度（`powerOf`）；方向＝手勢線投到地面（`aimOf`，和畫面共用 `camera`）。
- 圈落在獎品頂：整圈過得去→套進；壓到頂→`teeter`（卡住），圓心過邊就倒進去，沒過就滑掉。
- 每日：`hashStr('ring-'+台灣日期)`；改 `layout` 會讓當天獎品變掉。
- 只存本機：`rg.settings`、`rg.best`、`rg.daily`、`rg.dex`。沒有排行榜。

## 排行榜（2026-12-14 雙榜）
自由攤→主榜 ring；今日攤位→ring_d。主入口是自由模式，今日題是第二顆按鈕。
- 2026-12-16 優化：音效／震動靜音接 pg-juice（舊 rg.settings.snd=false 會轉成 pg.mute）、得分彈跳飄字、失誤晃動、成品圖 PGBoard.pics.ring、移除自製分享鈕；結算按鈕移到獎品圖上方，免捲動。
