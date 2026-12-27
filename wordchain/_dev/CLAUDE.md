# 詞語接龍對戰（wordchain）
網址 https://playgroundtw.com/wordchain/

## 檔案
- `_dev/words2.txt`（二字詞）、`_dev/idioms.txt`（四字成語）：**詞庫正本**，手寫的常見詞，空白分隔。只收常見詞，冷僻的別加。
- `_dev/tools/build.py`：讀上面兩個檔 → `words.js`（去重、只留 2／4 字、`BAN` 黑名單、pypinyin 算首尾無聲調拼音）。改詞庫後跑 `python3 wordchain/_dev/tools/build.py <jieba dict.txt.big>`（取得方式見 wordblock 的 jieba-pick.py）。`words.js` 別手改。
- `core.js`：規則 `check`、`candidates`（同字／同音）、AI `aiPick`、選項 `options`、限時 `timeLimit`、每日 `daily(台灣日期)`。瀏覽器與 node 共用。
- `app.js`：畫面、計時、排行榜。`sw.js` 改快取清單才把 `C` 加 1。圖示 `python3 wordchain/_dev/tools/make-icons.py`。
- `defs.js`：詞義 3,316 個（常見詞庫的 88%），教育部《國語辭典簡編本》，`_dev/tools/defs.py` 產生。**CC BY-ND：釋義不能改寫或刪節**，出處＋`moe-license.txt`（使用說明全文）必須留著。詞卡露一行（CSS 截），點開看全文、計時暫停；結算列出點錯的詞。
- 測試：`node wordchain/_dev/test.mjs`（詞庫格式、規則、每日可重現、200 局模擬：選項有解時含正解、AI 合法、後期會逼到難接字）。

## 玩法（使用者 2026-12-14 定）
- 選項（2026-12-23 使用者嫌太簡單後改）：4 個都用對的字開頭，**1 個真詞＋3 個錯別字**（`words.js` 第 4 欄，build.py 用同音字產生、確認不是真詞）；第 4 題起優先出成語。點錯扣 3 秒並顯示原本的詞。自由打字認得 `../wordblock/words.js` 整個大詞庫（`WC.extend`），打錯只提示。拼字方塊的 `words.js?v=` 加版時這裡的 index.html／sw.js 要一起改（測試會擋）。
- 同音：開局可切換；今日挑戰只算同字。
- 限時 15 秒，每接 5 個少 1 秒，最少 7 秒。時間到或認輸就結束。
- AI：前幾回合放水，越後面越常挑「接完後你可接的詞最少」的詞；AI 接不出就換新詞繼續。
- **限時連解（首頁主按鈕，主榜）**：總時間 3 分鐘（`SPRINT_TIME`），每題給一個起始詞（`sprintWord(rnd,n,used)`），接上一個＝1 分換下一題；跳過扣 15 秒（`SPRINT_SKIP`），點錯選項扣 3 秒。難度：每 6 題升一層，尾字可接詞數 ≥8 → 4–7 → 2–3 → 1，且保證至少 1 個沒用過的詞可接。只算同字。結算 `PGBoard.submit('wordchain', 題數)`（0 題送 null）。localStorage `wc.sprint`。
- 排行榜：主榜 `wordchain`＝限時連解題數；小榜 `wordchain_d`＝今日挑戰接的個數（`submitDaily`）。
- 每日：`hashStr('wc'+日期)` 當種子，起始詞與 AI 選擇都固定。每日分數＝玩家接的個數（0–999，越多越好）→ `wordchain_d`。
- localStorage：`wc.daily`（今日最佳）、`wc.homo`。

## 優化（2026-12-15）
- 手感接 `../pg-juice.js`：接對 good＋分數 pop／飄 +1、錯 bad＋shake、剩 3 秒每秒 tick 且字卡心跳、結算 win；HUD 有靜音鈕。
- 限時連解獎勵：自己打出三、四字詞 +2 秒（點選項不給）（`SPRINT_IDIOM`）、連續不跳過／不點錯每 5 題 +3 秒（`SPRINT_STREAK`／`SPRINT_BONUS`）；分數規則不變（題數）。
- 成品圖 `pic.js`：`WCPic(snap)` 把這局最後 40 個詞排成蛇形接龍卡，設 `PGBoard.pics.wordchain`。
- 開始畫面規則收進 `<details>`；結算主按鈕在分數正下方；按鈕 ≥44px、內文 ≥14px，375×667／320×568 不捲動。

## 2026-12-28（使用者說一直找不到字、玩不起來）
- AI 不再接出「玩家完全沒得接」的詞（沒得接就換新詞）；遊戲中有「提示」鈕，框出正解、扣 5 秒。
