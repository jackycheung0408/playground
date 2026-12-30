# 早餐店老闆娘（breakfast）
網址 https://playgroundtw.com/breakfast/

## 檔案
- `core.js`：規則、客人產生器、教學提示 `hint()`／`nextFor()`，**不能碰 DOM 或 Math.random**（index.html 和測試共用）。
- `index.html`：畫面（DOM＋SVG，內容變了才重畫）、聲音、操作（pointerdown 就動作）、排行榜。
- 改了 `sw.js` 快取清單才把 `breakfast-vN` 加 1。圖示由 `_dev/tools/make-icons.py` 產生。
- 測試：`node breakfast/_dev/test.mjs`（規則、每日種子、熟客老樣子、三種機器人分數分布、SQL 參數對得上）。

## 規則
- 180 秒＝06:00～10:00；7 點到 8 點半尖峰。三個座位，排隊超過 `QWAIT` 秒會走。
- 做餐：先拿底（蛋餅皮／漢堡包／吐司）→ 蛋、豬排要上鐵板（`HOT` 熟度門檻，焦了點掉扣 $5）→ 冷料、醬。料完全一樣才送得出去，順序不重要。
- 蛋：一般要半熟或全熟；客製「蛋煎熟一點」只收全熟、「蛋半熟」只收半熟。
- 飲料：先切冰熱、中大再點；倒 1.2 秒；名稱「大冰奶」這種台式簡稱。
- 點客人：沒打招呼先打招呼（坐下 `GREET` 秒內有效：+6 秒耐心、+$5）；有東西就送，全齊了再點一次開收銀。
- 找錢：玩家自己算；少找要重來、多找自己吸收。結帳時耐心剩一半以上 +$10。
- 熟客：前半段來一次（有暱稱），後半段說「老樣子」、單子變 ？？？；不問就做對 +$20，「忘了？問一下」扣 15% 耐心。
- 分數＝營收＋小費－浪費－多找的錢。
- 每日：`hashStr('breakfast-'+台灣日期)`；改 `guests()` 會讓當天客人變掉。
- 本機存：`bf.settings`、`bf.best`、`bf.daily`、`bf.learn`；暱稱／裝置共用 `pg.nick`／`pg.dev`。
- 雙榜（2026-12-14）：首頁主按鈕「開店・自由營業」（隨機客人）→ `PGBoard.submit('breakfast', 分數, #rBoardAt, {served,lost,wrong})`＝主榜；第二顆「今日客人」→ `PGBoard.submitDaily('breakfast', …)`＝小榜 `breakfast_d`。看榜 `PGBoard.open('breakfast')`。自己畫的榜與 `bf_*` RPC 已刪；`bf_daily.sql` 只剩歷史參考（每位客人 ≤ $220 的上限測試仍比對）。
- localhost 有 `window.__bf`（game、advance、act、start）給測試用。

## 手感（2026-12-16）
- 靜音走 `pg-juice.js`（`pg.mute`；舊 `bf.settings.snd=false` 會轉進去），震動走 `PGJuice.buzz`；鐵板滋滋聲仍自己合成（遵守全站靜音）。結算改用共用分享鈕＋`PGBoard.pics.breakfast`；結算主按鈕放榜單上面，320×568 免捲動。
- 自由模式每局抽狀況（core.js 的 TW、freeTw），今日挑戰不帶狀況；數字見 twist.md。
