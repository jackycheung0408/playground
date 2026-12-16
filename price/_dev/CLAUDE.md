# 猜多少錢（price）
網址 https://playgroundtw.com/price/

## 檔案
- `price/index.html`：遊戲。`<script id="core">` 是規則，不能碰 DOM 或 Math.random。
- `price/_dev/bank.tsv`：**題庫正本**。改完跑 `node price/_dev/tools/build.mjs` 產生 `price/questions.js`。
- `price/_dev/sources.json`：每個來源代號的網址和查價日期。**沒有可靠來源的題目不要收。**
- 測試：`node price/_dev/test.mjs`。圖示：`_dev/tools/make-icons.py`。改 `sw.js` 快取清單才把 `C` 加 1。

## 規則
- 一局 5 題，每題 100 分。誤差在容許內滿分（x 固定價 3%、~ 約價 6%、或 20 元以上差 1 元），猜到兩倍約 26 分。
- 滑桿範圍由題號決定（`range`），答案落在 20%～80%，所以看範圍猜不出答案。
- 每日：吃 2、用品 1、交通 1、生活 1；各類洗牌輪流出，同題至少隔 10 天。**改題庫會讓當天的題目變掉**，最好半夜前後再推。
- 只存本機：`pr.settings`、`pr.best`、`pr.daily`、`pr.now`（今日玩到一半）、`pr.seen`。沒有排行榜。

## 會過期的價格（改價時先看這些）
- t14 油價每週變；f46 蛋價；f33 50嵐 2026-12-30 漲價；l09、l10 最低工資 2027-01-01 調成 30,900／205；t06～t08 計程車可能調漲。
- 監理、法規題除非修法不會變。國內郵資要看中華郵政公告。
- 雙榜（2026-12-14）：「無限練習」每 5 題總分上主榜 `price`（主按鈕）；「今日 5 題」第一次成績上小榜 `price_d`。上面「沒有排行榜」已過時。
- 手感（2026-12-16）：音效／震動／靜音走 `pg-juice.js`（舊 `pr.settings.mute` 啟動時轉成 `pg.mute`）；答案揭曉有彈跳飄字、猜差太多晃動；結算用共用分享鈕＋成品圖 `PGBoard.pics.price`；矮螢幕（≤640px）結算縮排，主按鈕不用捲動。
