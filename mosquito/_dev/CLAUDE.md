# 半夜打蚊子（mosquito）
網址 https://playgroundtw.com/mosquito/

## 檔案
- `mosquito/index.html`：整個遊戲。`<script id="core">` 是規則，**不能碰 DOM 或 Math.random**；第二個 script 是畫面、聲音、操作。
- 改了 `sw.js` 快取清單才把 `C` 加 1。圖示由 `_dev/tools/make-icons.py` 產生。
- 測試：`node mosquito/_dev/test.mjs`（種子、規則、放著不玩會輸、亂點會輸、模擬真人過關率）。

## 規則
- 蚊子飛（有嗡嗡聲）→ 停下來吸血（沒聲音、微弱紅光）→ 吸完 +1 包再飛走。停著時點到就打死；空中也打得到，但範圍小、分數高。
- 輸：被叮 5 包，或室友吵醒值滿 100（打空 +16、開燈 +18、打中 +3，慢慢下降）。過關：全打死，或撐到天亮。
- 開燈 3 次、每次 1.2 秒；開 0.8 秒後停著的蚊子會被嚇飛。
- 自由模式一晚比一晚難（`cfgOf`），過關消 2 包；每日是固定難度的一晚（`DAILY`）。
- **左右＝聲道，高低＝音高**；兩側聲波條的長短和位置代表同一份資訊，沒聲音也能玩（`levels`）。改聲音要兩邊一起改。
- 每隻蚊子用自己的亂數（種子＋編號），玩家怎麼打不影響別隻的路線。
- 每日：`hashStr('mosquito-'+台灣日期)`；改 `SPOTS`、`DAILY` 會讓當天內容變掉。
- 只存本機：`mq.settings`、`mq.best`、`mq.daily`。沒有排行榜。

## 排行榜（2026-12-14 雙榜）
連續守夜累計→主榜 mosquito（每過一晚就送）；今天這晚→mosquito_d。主入口是自由模式，今日題是第二顆按鈕。
- 2026-12-16 優化：靜音接 pg-juice（舊 mq.settings.snd=false 轉 pg.mute）、打死分數彈跳、被叮時鐘晃動、成品圖 PGBoard.pics.mosquito、移除自製分享鈕、結算按鈕移到統計上方免捲動。
