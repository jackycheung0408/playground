# 洗碗槽大作戰（dishes）

> 正本在 playground repo 的 `dishes/`；網址 https://jackycheung0408.github.io/playground/dishes/

## 檔案
- `dishes/index.html`：整個遊戲（2D Canvas；音效 WebAudio 合成）。
  - `<script id="core">`：遊戲核心（`Game`、`KINDS`、`multOf`／`scoreOf`），**不能碰 DOM**，測試直接拿來跑。
  - 第二個 `<script>`：畫圖、操作、選單、結算、排行榜。
- `dishes/sw.js`：離線用，排行榜不快取。改快取清單才把 `C` 加 1。
- 圖示：`_dev/tools/make-icons.py`。
- `_dev/supabase/dish_daily.sql`：每日排行榜（專案 `gerqdagicybtyilihvvm`）。**套用要先問使用者。**
- 測試：`node dishes/_dev/test.mjs`。

## 玩法（使用者定案 2026-12-13：限時 90 秒、不做每日一題、要線上排行榜）
- 手指在碗盤上搓：油漬、醬汁、飯粒（飯粒較難搓）。剩 ≤4% 髒＝發亮，按「沖水」。
- 沖好後碗盤在碗架上方左右晃（起點在左或右端，越高晃越快），點一下放下。和上一個差 <0.07 吸齊＝完美。
- 倒：和上一個差 >0.45（放歪）、整疊平均偏移 >0.3（太偏）、第 11 個（太高）。倒了整疊沒分。
- 按「收進櫃子」才得分：`round(基本分加總 × (1+0.25×(n-1)))`，盤子 10、飯碗 15、大碗公 25。時間到自動收。**改計分要一起改 SQL 的 `dish_sane`**，測試會抓。
- 排行榜：每日（台灣時間）每台裝置留最高分；RPC `dish_submit`／`dish_board`／`dish_report`；暱稱 `pg.nick`、裝置 `pg.dev`。
- localStorage：`ds.snd`、`ds.best`、`ds.daily`。
