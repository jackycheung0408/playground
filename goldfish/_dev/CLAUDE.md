# 夜市撈撈樂（goldfish）

> 正本在 playground repo 的 `goldfish/`；網址 https://playgroundtw.com/goldfish/

## 檔案
- `goldfish/index.html`：整個遊戲（2D Canvas；音效用 WebAudio 合成）。
  - `<script id="core">`：遊戲核心（`Game` 類別、魚種 `KINDS`、計分 `scoreOf`／`multOf`），**不能碰 DOM**，測試會直接拿來跑。
  - 第二個 `<script>`：畫圖、操作、選單、結算。排行榜用全站 `../pg-board.js`（沒有自己的榜畫面）。
- `goldfish/sw.js`：離線用。自己的檔案網路優先、字型先用快取、排行榜不快取。改了快取清單才把 `C` 加 1。
- `goldfish/manifest.webmanifest`、圖示（`_dev/tools/make-icons.py` 產生）。
- `_dev/supabase/gf_daily.sql`：舊的每日榜（已停用，資料搬進 `pg_scores`）；裡面的 `gf_sane` 仍是計分公式的對照，測試會比。
- 測試：`node goldfish/_dev/test.mjs`（push 前 hook 會跑）：語法、計分與 SQL 一致、排行榜走 pg-board、機器人跑 300 局確認分數都在 SQL 允許範圍、每日種子可重現。

## 玩法（使用者定案）
- 一局固定 90 秒；最後 15 秒狂歡時段（魚 16 隻、游速 ×1.25）。
- 按住＝下網（可拖），放開＝撈起。直接砸在魚上魚會逃；網靜止 0.8 秒後附近的魚會好奇靠近。
- 紙網耐久 100：泡水 4/秒、移動 12×速度/秒、烏龜碰到 +28/秒；撈起扣網內魚重量（魚在網框邊 ×0.6）。重量 ≥ 耐久＝破網，跑掉、停 2 秒、連擊歸零。空網也斷連擊。
- 魚：紅金魚 10、花斑 20、黑泡眼 40、金鱗 100（13 秒後游走）；烏龜撈不起來。
- 每網分數 `round((魚分加總 + 5×n×(n-1)) × 倍率)`，倍率 `min(3, 1+0.15×(連擊-1))`。**改計分要一起改 SQL 的 `gf_sane`**，測試會抓。
- **雙榜示範**（2026-12-14）：「自由玩」每局隨機一池魚，上**主榜** `goldfish`（今日／歷史最佳）；「今日挑戰」種子 `hashStr('goldfish-'+台灣日期)`，大家同一池魚，上**今日題小榜** `goldfish_d`（`PGBoard.submitDaily`）。附加欄位 fish／gold／big／combo 進 `p_extra`，榜上名字下顯示撈幾隻。

## 規則
- 每日以**台灣時間**午夜換池：前端 `dayKey()` 用 UTC+8，SQL 用 `gf_today()`（Asia/Taipei）。
- 排行榜只走 `pg-board.js`（`pg_submit／pg_board／pg_report`，上下限在根目錄 `_dev/supabase/pg_scores.sql` 的 `goldfish`、`goldfish_d`）。舊 `gf_*` RPC 只剩改版前快取頁面經 `PGBoard.legacy` 轉到 `goldfish_d`。
- 暱稱／裝置：全站共用 `pg.nick`／`pg.dev`（舊的 `gf.nick`／`gf.dev` 開站時搬過去）。
- localStorage：`gf.settings`、`gf.daily`（今日挑戰最高）、`gf.best`（自由玩最高）。
- 回覆用繁體中文，簡短。
- 2026-12-16 優化：靜音接 `PGJuice`（選單鈕同步全站 `pg.mute`）、震動走 `PGJuice.buzz`、得分／連擊彈跳、破網晃動、成品圖 `PGBoard.pics.goldfish`、暫停鈕 44px。
- **本局狀況**（2026-12-30）：自由模式每局抽一種 `TWISTS`（`pickTwist(seed,上一局)`，上一局存 `gf.tw`），`new Game(seed,false,tw)`；今日挑戰不傳 tw，和以前完全相同（測試會和 origin/main 比 20 天）。開局橫幅、分數下小字、結算標題帶名稱。效果與分數比例見 `_dev/twist.md`；機器人在 `_dev/bot.js`，公平性在 `_dev/twist-worker.mjs`（3 個執行緒）。
