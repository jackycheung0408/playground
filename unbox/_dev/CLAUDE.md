# 拆快遞箱（unbox）

> 網址 https://playgroundtw.com/unbox/ ；測試 `node unbox/_dev/test.mjs`

## 檔案
- `index.html`：整個遊戲。`<script id="core">` 是規則與 30 種小物（SVG 字串），**不能碰 DOM**；第二個 `<script>` 是 Canvas 畫面、手勢、音效、圖鑑。
- `sw.js`：自己的檔案網路優先；改快取清單才把 `C` 加 1。圖示由 `_dev/tools/make-icons.py` 產生。
- `_dev/games-entry.json`：根目錄 `games.json` 的條目底稿（已加入）。

## 玩法
- 一進來就是箱子，沒有選單：劃膠帶 → 掀兩片箱蓋（點或往外滑）→ 捏泡泡（可拖曳連捏）→ 開出小物 → 再開一箱。
- 捏到四成可「直接撕開」，全破自動開。650 毫秒內接著捏算連捏，音高跟著升。
- 機率：普通 62、少見 26、稀有 10、傳說 2（%）。保底：10 箱內必有稀有以上；連續 4 個重複，下一個必是沒有的。
- 重複 3 個銀框、8 個金框。
- 今日包裹：台灣午夜換箱，種子 `unbox-日期`，全站同一箱、稀有以上、32 顆泡泡。每天收藏只算一次，可重玩刷分，不影響保底。
- 分數：每顆 10＋連捏數（上限 20）；全破再加 200 與 20 秒內的時間分（每秒 20）。沒有排行榜。

## localStorage
`ub.save`（got 收藏數、opened、dry、dup、chain）、`ub.daily`（day、score）、`ub.mute`。
- 2026-12-16 優化：靜音接 `PGJuice`（`ub.mute` 不再用）、開箱結果彈跳、成品圖 `PGBoard.pics.unbox`、返回鈕改「‹ Playground」。
