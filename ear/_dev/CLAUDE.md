# 掏耳朵小舖（ear）
網址 https://playgroundtw.com/ear/

## 檔案
- `ear/index.html`：整個遊戲。`<script id="core">` 是規則，**不能碰 DOM 或 Math.random**；第二個 script 是畫面、聲音、操作。
- 改了 `sw.js` 快取清單才把 `C` 加 1。圖示由 `_dev/tools/make-icons.py` 產生。
- 測試：`node ear/_dev/test.mjs`（種子、耳屎位置、溫柔／亂戳機器人、各種手感）。

## 規則
- 相對拖曳控制耳扒；y 是深度（0 洞口、L 耳膜）。碰到耳屎來回刮→撬鬆→勾住→拉出洞口。
- 痛：推牆超過 `limit`、離耳膜 62 內、硬刮沒軟化的硬塊、噴嚏時亂動。舒服度 0 結束。
- 濕的刮太快沒用；硬塊先滴軟化液（數量＝硬塊＋1，附近沒硬塊不會浪費）；拉太快會掉。
- 每日：`hashStr('ear-'+台灣日期)`、固定 lv 3；改 `makeEar`、`ITEMS`、`CUSTS` 會讓當天客人變掉。
- 開店：一位接一位，舒服度 +35 延續，越後面耳道越長。
- 只存本機：`er.settings`、`er.best`、`er.daily`、`er.dex`。沒有排行榜。
- 畫風：粗黑框卡通、不寫實、不流血；選單要留「這是遊戲」提醒。

## 排行榜（2026-12-14 雙榜）
開店營業累計→主榜 ear（每位客人後送累計）；今日客人→ear_d。主入口是自由模式，今日題是第二顆按鈕。
- 2026-12-16 優化：靜音接 pg-juice（舊 er.settings.snd=false 轉 pg.mute）、挖到耳屎舒服度條彈跳、痛時晃動、成品圖 PGBoard.pics.ear、移除自製分享鈕、結算按鈕移到耳屎圖上方免捲動。
