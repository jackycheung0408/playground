# 詞語接龍對戰（wordchain）
網址 https://jackycheung0408.github.io/playground/wordchain/

## 檔案
- `_dev/words2.txt`（二字詞）、`_dev/idioms.txt`（四字成語）：**詞庫正本**，手寫的常見詞，空白分隔。只收常見詞，冷僻的別加。
- `_dev/tools/build.py`：讀上面兩個檔 → `words.js`（去重、只留 2／4 字、`BAN` 黑名單、pypinyin 算首尾無聲調拼音）。改詞庫後跑 `python3 wordchain/_dev/tools/build.py`。`words.js` 別手改。
- `core.js`：規則 `check`、`candidates`（同字／同音）、AI `aiPick`、選項 `options`、限時 `timeLimit`、每日 `daily(台灣日期)`。瀏覽器與 node 共用。
- `app.js`：畫面、計時、排行榜。`sw.js` 改快取清單才把 `C` 加 1。圖示 `python3 wordchain/_dev/tools/make-icons.py`。
- 測試：`node wordchain/_dev/test.mjs`（詞庫格式、規則、每日可重現、200 局模擬：選項有解時含正解、AI 合法、後期會逼到難接字）。

## 玩法（使用者 2026-12-14 定）
- 選項（2 正解＋同音／陷阱湊 4 個）＋自由打字；點錯扣 3 秒，打錯只提示。
- 同音：開局可切換；今日挑戰只算同字。
- 限時 15 秒，每接 5 個少 1 秒，最少 7 秒。時間到或認輸就結束。
- AI：前幾回合放水，越後面越常挑「接完後你可接的詞最少」的詞；AI 接不出就換新詞繼續。
- 每日：`hashStr('wc'+日期)` 當種子，起始詞與 AI 選擇都固定。排行榜 pg-board `wordchain`，分數＝玩家接的個數（0–999，越多越好）。
- localStorage：`wc.daily`（今日最佳）、`wc.homo`。
