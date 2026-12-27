# 療癒小舖（relax）
網址 https://playgroundtw.com/relax/ ；測試 `node relax/_dev/test.mjs`

- 2026-12-28 使用者：療癒型（掏耳朵、貼膜、美容…）全部併在一起，不要一個功能拆一款。六種服務一間店：掏耳朵 ear、清粉刺 pore、貼膜 film、刮地板 scrape、沖騎樓 wash、拆包裹 unbox。
- **新的紓壓點子一律加成一種服務**：在 `core.js` 的 `KINDS` 加一筆（步驟只有六種：wipe 擦、scrape 刮、pull 拉、push 推、slit 劃、pop 捏），`art.js` 加 `scenes.<id>`，需要的話加 `LAY` 髒污和 `tool`。`CUSTOMERS`／`MAX`／SQL 上限跟著種類數改。
- 自由模式、今日挑戰＝六位客人、六種各一次；不會失敗、沒有倒數。每位最多 1000（細心 600＋俐落 400），總分上限 6000。今日種子 `relax-台灣日期`。「挑一樣做」不送榜。
- 太用力才扣分：拉太快會痛、推太快氣泡分裂；一般力道不會扣。
- 客人圖用 `../stall/art.js` 的 `ART.person`，改那個檔要顧到這裡（sw.js 有放）。
- localStorage：`rx.best`、`rx.daily`、`rx.items`（拆到的小物編號，`ITEM` 順序不能動，只能往後加）。
- 六款原版資料夾、網址、紀錄、排行榜都保留，`games.json` 標 `"in":"relax"`，從「挑一樣做 → 原本的完整版」進去。
- 排行榜代號 `relax`／`relax_d`（SQL 已寫進 `pg_scores.sql`，**待套用**，要先問使用者）。改 js 要把 index.html 和 sw.js 的 `?v=` 一起加 1。
