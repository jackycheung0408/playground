# 一刀削蘋果（apple）

> 網址 https://playgroundtw.com/apple/ ；測試：`node apple/_dev/test.mjs`

- `apple/index.html`：整個遊戲。`<script id="core">` 是規則核心（`Peel`、`buildTrack`、`dailyFruit`），**不能碰 DOM**，測試直接拿來跑。第二段是畫面、果皮繩子（verlet）、音效、選單。
- 操作：相對拖曳，手指在下方畫圈、刀尖在上方水果上，手指不會擋住。`set.gain` 是拇指圈大小。`step()` 會把刀尖輕輕拉回刀路（輔助）。
- 張力滿 1 就斷：太快、太慢、偏離、碰到碰傷會增加，正常會回復。手感調 `AP`（LO／HI 速度、OK／OFF 偏離）。
- 分數＝果皮 cm × 完整度。三星＝削完且完整度 88% 以上。
- 每日：種子 `apple-`＋台灣日期，可重玩。只存本機（`ap.set`、`ap.best`、`ap.daily`），沒有排行榜、不碰 Supabase。
- 水果加在 `FRUITS`（外形在 `shapeR`）。改快取清單才把 sw.js 的 `C` 加 1。圖示用 `_dev/tools/make-icons.py`。

## 排行榜（2026-12-14 雙榜）
自由削（隨機水果）→主榜 apple（分數×10）；今日水果→apple_d。主入口是自由模式，今日題是第二顆按鈕。

## 手感（2026-12-16）
音效／震動走 `pg-juice.js`，靜音＝全站 `pg.mute`（舊 `ap.set.snd=false` 啟動時搬過去一次）；每 10 cm 彈跳、斷皮晃動、結算 `PGBoard.pics.apple` 成品圖。
