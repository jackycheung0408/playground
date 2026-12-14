# 一筆畫台灣（onestroke）

> 網址 https://playgroundtw.com/onestroke/

## 檔案
- `onestroke/index.html`：整個遊戲（Canvas）。`<script id="core">` 是核心（產生器 `generate`、`Puzzle`），不能碰 DOM，測試直接跑。
- `sw.js`：離線用，排行榜不快取。
- 圖示：`_dev/tools/make-icons.py`；封面 `covers/onestroke.webp` 是實際遊玩截圖。
- `_dev/supabase/stroke_daily.sql`：每日排行榜（專案 `gerqdagicybtyilihvvm`）。**套用要先問使用者。**（2026-12-13 寫好，尚未套用）
- 測試：`node onestroke/_dev/test.mjs`（1500 題驗證都有解）。

## 玩法（使用者定案 2026-12-13：每日 3 關遞增、無限練習、每日排行榜）
- 台灣輪廓遮罩切成格子（5×9、6×11、7×13）。產生器在陸地上隨機走一條不重複的路（Warnsdorff＋亂數，取最長），走到的格子＝景點，沒走到＝山 → **保證有解**。
- 從 ⭐ 起點拖曳，上下左右一格一格走；拖回前一格＝退一步；點路上的格子＝剪回那裡。
- 雙榜（2026-12-14）：**自由挑戰**＝隨機 3 關（小中大）總秒數 → 主榜 pg-board `onestroke`；**今日挑戰**＝`dailySeed(台灣日期, 關)` 三關 → 小榜 `onestroke_d`（`submitDaily`）。都是毫秒、越少越好，5 秒～1 小時。練習不上榜。舊 `stroke_*` RPC 經 `PGBoard.legacy` 轉到 `onestroke_d`。`_dev/supabase/stroke_daily.sql` 已不用。
- 縣市名貼在最近的景點上，只是裝飾。
- localStorage：`os.daily`、`os.free`（自由最快毫秒）；暱稱 `pg.nick`、裝置 `pg.dev`。
