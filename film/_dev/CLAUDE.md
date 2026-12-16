# 貼膜師傅（film）
網址 https://playgroundtw.com/film/

- `film/index.html`：整個遊戲。`<script id="core">` 是規則核心，**不能碰 DOM 或 Math.random**；第二個 script 是畫面、聲音、操作。
- 圖示：`_dev/tools/make-icons.py`。改 `sw.js` 快取清單才把 `C` 加 1。
- 測試：`node film/_dev/test.mjs`（機器人貼完 12 關＋30 天每日、分裂、每日種子）。
- 座標：螢幕寬 100 格；階段 wipe→align→lay→squeeze→done。
- 氣泡＝一群空氣粒子（`air`），`relax` 讓它們聚成一團，`push` 是刮卡推、`vent` 是碰到邊緣或鏡頭孔就排掉；畫面用 metaball 畫。
- 刮卡速度超過 `limit()` 就分裂；曲面邊 ×0.7、摺痕 ×0.65。貼下速度超過 `vl` 會多包氣泡。
- 評分：氣泡 45（零顆才滿分）＋對齊 25＋灰塵 20＋時間 10；90／75／50 為三／二／一星，一星以上解鎖下一關。
- 每日種子 `hashStr('film-'+台灣日期)`；改生成邏輯會讓當天手機變掉。
- 只存本機：`fm.settings`、`fm.best`、`fm.open`、`fm.daily`。沒有排行榜。

## 排行榜（2026-12-14 雙榜）
新增「連續接單」：隨機手機一支接一支，累計分數，0 星就收店→主榜 film；今日手機→film_d；關卡模式不上榜。主入口是自由模式，今日題是第二顆按鈕。

## 手感（2026-12-16）
音效／震動走 `pg-juice.js`，靜音＝全站 `pg.mute`（舊 `fm.settings.snd=false` 搬一次）；結算用共用分享鈕＋`PGBoard.pics.film`；關卡鈕 4 欄（320 寬 6 欄會小於 44px）。
