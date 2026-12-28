# 洗碗槽大作戰（dishes）

> 正本在 playground repo 的 `dishes/`；網址 https://playgroundtw.com/dishes/

## 檔案
- `dishes/index.html`：整個遊戲（2D Canvas；音效 WebAudio 合成）。
  - `<script id="core">`：遊戲核心（`Game`、`KINDS`、`multOf`／`scoreOf`），**不能碰 DOM**，測試直接拿來跑。
  - 第二個 `<script>`：畫圖、操作、選單、結算、排行榜。
- `dishes/sw.js`：離線用，排行榜不快取。改快取清單才把 `C` 加 1。
- 圖示：`_dev/tools/make-icons.py`。
- `_dev/supabase/dish_daily.sql`：每日排行榜（專案 `gerqdagicybtyilihvvm`）。**套用要先問使用者。**
- 測試：`node dishes/_dev/test.mjs`。

## 玩法（使用者定案 2026-12-13：限時 90 秒、不做每日一題、要線上排行榜）
- 手指在碗盤上搓：油漬、醬汁、飯粒（飯粒較難搓）。剩 ≤4% 髒＝發亮，0.3 秒後自動沖水（2026-12-28 拿掉沖水鈕）。
- 沖好後碗盤在碗架上方左右晃（起點在左或右端，越高晃越快），點一下放下。和上一個差 <0.07 吸齊＝完美。
- 倒：和上一個差 >0.45（放歪）、整疊平均偏移 >0.3（太偏）、第 11 個（太高）。倒了整疊沒分。
- 按「收進櫃子」才得分：`round(基本分加總 × (1+0.25×(n-1)))`，盤子 10、飯碗 15、大碗公 25。時間到自動收。**改計分要一起改 SQL 的 `dish_sane`**，測試會抓。
- 雙榜（2026-12-14）：主按鈕「自由洗」隨機種子 → `PGBoard.submit('dishes', 分數, #rBoardAt, {dishes,best,falls})`＝主榜；第二顆「今日一槽」種子 `hashStr('dishes-'+台灣日期)`（全台同一批碗盤）→ `PGBoard.submitDaily('dishes', …)`＝小榜 `dishes_d`。看榜 `PGBoard.open('dishes')`。自己畫的榜與 `dish_*` RPC 已刪；`dish_daily.sql` 只剩歷史參考（`dish_sane` 計分檢查測試仍會比對）。
- localStorage：`ds.snd`、`ds.best`、`ds.daily`。
- 加秒（2026-12-15）：連 3 個以上完美疊放每個 +2 秒、金邊碗（`gold`，base 25，比較髒）疊上 +4 秒，一局最多 +20 秒（`DS.BONUS`，結束看 `g.limit()`）。計分公式不變。
- 手感接 `../pg-juice.js`（震動、靜音共用 `pg.mute`，舊 `ds.snd`=false 會轉成靜音）；結算成品圖 `#rPic`＝`PGBoard.pics.dishes`。
- 2026-12-28 改版（使用者：看不懂怎麼玩、畫質像小畫家）：上方固定顯示三步驟＋一句提示（`guide()`）；第一次玩先練習一個（`tut`，不計時不計分，`ds.tut` 記做過，說明頁可重看）；放下時有對準線（綠＝完美、黃＝可以、紅＝會倒）；太久沒動會用菜瓜布示範。
- 畫面用裝置原生解析度平滑繪製（2026-12-28 使用者定：遊戲裡不要低解析像素）：座標單位仍是 `PX`＝2 CSS px，工具在根目錄 `pg-hd.js`（`HD.spr／pick／on`），碗盤／髒污用 `spr()` 產生並快取，文字用 `otext`。不要改回縮小畫布再放大。
