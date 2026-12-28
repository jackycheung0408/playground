# 鑼鼓打妖（drumfight）
網址 https://playgroundtw.com/drumfight/ 。測試：`node drumfight/_dev/test.mjs`（約 15 秒，含配樂音準檢查）。

**2026-12-28 整款重做**（使用者：看起來該是打鼓跟歌的遊戲，沒有一般音樂體驗會很差）。舊的路線圖、符咒、點／滑／長按全部拿掉。

## 玩法
- 音符由右往左跑到圈圈：紅＝咚（中間的鼓）、藍＝鏘（兩邊的鈸）、黃條＝連打。鍵盤 F／J／空白＝咚，D／K＝鏘，Esc 暫停。
- 完美 ±55ms、不錯 ±120ms；打錯種類算漏掉。收服條過 65% 就收服妖怪，中途不會失敗。
- 滿分 簡單 1 萬／普通 1.5 萬／困難 2 萬，連打每下 +40（每條最多 12 下），一定低於 SQL 上限 3 萬（測試會擋）。
- 「自由模式」送主榜 `drumfight`；「今日挑戰」依日期輪一首、固定普通，送 `drumfight_d`。

## 檔案
- `core.js`：歌（旋律＋和弦的文字譜，寫法見檔頭）、`build` 時間軸、`chart` 由旋律自動排譜、`Play` 判定計分。
- `synth.js`：把時間軸算成一整段立體聲（純運算）；`render-worker.js` 在背景算，不行就在主執行緒算。只快取最近一首。
- `app.js`：畫面（原生解析度向量圖，`../pg-hd.js`＋`layer()` 快取；2026-12-28 使用者定：遊戲裡不要低解析像素）、音訊時鐘同步、流程。暫停頁可調對拍（`drumfight.off` 毫秒）。
- localStorage：`drumfight.songs`（每首每難度最佳）、`drumfight.diff`、`drumfight.off`。

## 加歌
- 只能用傳統民謠、作者過世超過 70 年的曲子或原創，編曲自製；在 `P` 寫樂句、`SONGS` 加一筆、`app.js` 的 `MON` 加一隻妖怪。
- 改 core／synth／app 要同時改 index.html 和 sw.js 的 `?v=`，並把 `C` 加 1。
