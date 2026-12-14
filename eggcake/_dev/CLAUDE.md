# 跳房子雞蛋糕（eggcake）

> 正本在 playground repo 的 `eggcake/`；網址 https://playgroundtw.com/eggcake/

## 檔案
- `eggcake/index.html`：整個遊戲（2D Canvas；音效 WebAudio 合成）。
  - `<script id="core">`：遊戲核心（`Game`、`EC`、`cakePts`），**不能碰 DOM**，測試直接拿來跑。
  - 第二個 `<script>`：畫圖、操作、選單、結算、排行榜。
- `eggcake/sw.js`：離線用，排行榜不快取。改快取清單才把版號加 1。
- 圖示：`_dev/tools/make-icons.py`。封面 `covers/eggcake.webp` 是實際遊玩截圖。
- `_dev/supabase/egg_daily.sql`：每日排行榜（專案 `gerqdagicybtyilihvvm`）。**還沒套用，套用要先問使用者。**
- 測試：`node eggcake/_dev/test.mjs`。

## 玩法（使用者定案 2026-12-13：限時 60 秒、每日挑戰、每日排行榜）
- 3×3 烤盤。點空模具倒麵糊 → 火候條到金色區（c 0.85～1.1）點一下翻面；c<0.6 翻＝沒熟、c>1.45＝焦。
- 翻面後烤熟會跳出模具，空中點它接進紙袋；跳到 ≥80% 高度接＝完美。沒接到＝掉了。
- 每顆 `10＋金黃5＋完美5＋min(連續-1,10)`，所以 10～30 分。**改計分要一起改 SQL 的 `egg_sane`**，測試會抓。
- 速度隨時間從 1 到 2.3 倍。
- 雙榜（2026-12-14）：主按鈕「自由烤」隨機種子 → `PGBoard.submit('eggcake', 分數, #rBoardAt, {cakes,best,miss})`＝主榜；第二顆「今日挑戰」種子 `hashStr('eggcake-'+台灣日期)` → `PGBoard.submitDaily('eggcake', …)`＝小榜 `eggcake_d`。看榜 `PGBoard.open('eggcake')`。自己畫的榜與 `egg_*` RPC 已刪；`egg_daily.sql` 只剩歷史參考。
- localStorage：`ec.snd`、`ec.best`、`ec.daily`。
