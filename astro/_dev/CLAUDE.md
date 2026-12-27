# 星座命盤占卜（astro）
網址 https://playgroundtw.com/astro/ ，占卜類、不接排行榜。

## 檔案
- `core.js`：純計算——時區（`Intl`，含台灣歷史日光節約）、行星地心視黃經、上升／天頂、Placidus（緯度 >66° 改整宮制）、相位、元素。
- `astronomy.js`：[astronomy-engine](https://github.com/cosinekitty/astronomy) 2.1.19 的 `astronomy.browser.min.js`（MIT，授權寫在檔頭，不要改）。
- 合盤 `match()`：四項分數＝星座元素底分＋跨盤相位（交換兩人結果相同）。今日提醒 `daily()`：當天中午行星對照本命盤＋輪替小任務。對方資料存 `localStorage['as.partner']`，只能從城市清單選出生地。
- `text.js`：解讀文字（全部自創、白話；順序牡羊→雙魚）。`places.js`：出生地清單。
- `app.js`：表單、結果頁、星盤 canvas、分享圖。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 astro/_dev/tools/make-icons.py`。
- 測試：`node astro/_dev/test.mjs`（用公開星曆值與日出／正午對答案）。

## 規則
- **出生資料只留在裝置**（`localStorage['as.birth']`、對方的 `as.partner`）：不上傳、不進網址、不送統計；分享文字和網址只含星座。
- 分享圖預設只放星座（合盤圖只放星座和分數）；「圖上放星盤」要使用者自己勾（星盤看得出生日）。
- 不知道出生時間：以當地中午算，不顯示上升／宮位，月亮不列相位，當天換星座就兩個都寫。
- 畫面保留「僅供娛樂」。
