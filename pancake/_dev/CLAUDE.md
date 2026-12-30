# 蔥抓餅快手（pancake）
網址 https://playgroundtw.com/pancake/

## 檔案
- `pancake/index.html`：整個遊戲。`<script id="core">` 是規則，**不能碰 DOM 或 Math.random**；第二個 script 是畫面、聲音、操作。
- 改了 `sw.js` 快取清單才把版本加 1。圖示由 `_dev/tools/make-icons.py` 產生。
- 測試：`node pancake/_dev/test.mjs`（規則、每日種子、機器人分數分布）。

## 規則
- 90 秒；四爐，下排兩爐先開，20 秒、42 秒各多一爐（`OPEN`）。
- 熟度門檻 `RAW/GOLD/OVER/BURN`；外圈顏色＝底下那面的熟度，滋滋聲跟著變。
- 點＝下餅／送出，上滑＝翻面，左右撥＝抓鬆（4 下），下滑＝丟掉，拖料＝加料。
- 送出自動給料完全相同、最沒耐心的客人；料不合、沒熟、焦了都送不出去。
- 完美＝兩面金黃＋抓鬆；連擊每次多 10 分（最多 50），不完美或客人走掉歸零。
- 每日：`hashStr('pancake-'+台灣日期)`；改 `guests` 會讓當天客人變掉。
- 只存本機：`pc.settings`、`pc.best`、`pc.daily`、`pc.learn`（教學做完幾張）。沒有排行榜。
- localhost 有 `window.__pc`（game、advance、draw）給測試用。

## 排行榜（2026-12-14 雙榜）
自由開攤→主榜 pancake；今日客人→pancake_d。主入口是自由模式，今日題是第二顆按鈕。
- 2026-12-16 優化：靜音接 pg-juice（舊 pc.settings.snd=false 轉 pg.mute）、完美送出分數彈跳飄字、客人走掉晃動、成品圖 PGBoard.pics.pancake、移除自製分享鈕、結算按鈕移到統計上方免捲動。

## 本局狀況（2026-12-30）
自由模式每局抽一種劇本（`TWISTS`：平常日、校外教學、寒流來了、加蛋免費、網紅來拍、午後雷雨、瓦斯怪怪），`new Game(seed, tw)`；今日客人不帶 tw，內容不變（測試有雜湊比對）。數字表 `_dev/twist.md`。
