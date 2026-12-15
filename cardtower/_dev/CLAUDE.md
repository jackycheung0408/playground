# 小吃爬塔（cardtower）
網址 https://playgroundtw.com/cardtower/

## 檔案
- `core.js`：全部規則（Node／頁面共用，確定性：同種子＋同選擇＝同結果；亂數狀態存在 `r.rs`）。
  - 卡牌 `C`：`o(u)` 回效果陣列（d 傷害／da 全體／b 格擋／dr 抽／e 能量／ap 給狀態／aa 全體狀態／me 自己狀態／pe 得珍珠／sp 花珍珠／x 消耗／fn 特殊 `FN`）。說明文字由效果自動生成（`desc`），改數字不用另改字。`cu`＝升級後費用、`need`＝要幾顆珍珠才能打。
  - 角色 `CH`：鹽酥雞師傅（火力、燙傷、消耗，80 血）、珍奶店員（珍珠、格擋、抽牌，72 血），各 34 張（含起始 3 種）。
  - 狀態 `ST`：火力 str、穩手 dex、軟爛 weak、破皮 vuln、燙傷 burn、刺 thorn、越吃越壯 ritual，與 `p_` 開頭的能力。
  - 敵人 `E`／遭遇 `ENC`（每幕 easy／norm／elite／boss）。招式欄位 d×x、b、me、pl、ally、add（塞焦渣）。`ai.cycle` 固定循環，沒有就隨機（同招不連三次）。
  - 遺物 `R`（`boss:1` 是魔王遺物，加能量但有代價）；事件 `EV`；商店 `shopRoom`。
  - 地圖 `genMap`：每幕 11 排（第 1 排全戰鬥、第 6 排寶箱、第 11 排休息）＋魔王，連線不交叉。
  - 分數 `score`：通過房間×10＋擊倒×3＋菁英×25＋魔王×100＋（破關 300＋剩餘生命）。
- `app.js`：畫面。存檔 `cardtower.save`（整個 run JSON；戰鬥只存「進房那刻」，中途離開＝該場從頭打），戰績 `cardtower.stats`，角色選擇 `cardtower.ch`。`?cover` 開封面用的戰鬥畫面。
- `pic.js`：結算成品圖（角色、層數進度條、遺物、最終牌組），結算時設 `PGBoard.pics.cardtower`。
- 手感接 `../pg-juice.js`（2026-12-15）：出牌卡片飛向目標、受擊閃白晃動、擊倒倒下動畫、音效震動，頂列有靜音鈕。敵人意圖顯示招式名與格擋數，主角欄顯示「敵人這回合打 X，會吃 Y」。`?end` 開結算版面（截圖用）。
- 圖示：`python3 cardtower/_dev/tools/make-icons.py`。封面：無頭 Chrome 開 `index.html?cover`（放 375 寬 iframe）截圖裁 360×360。
- `sw.js` 改了快取清單才把 `C` 加 1。
- 測試：`node cardtower/_dev/test.mjs`（卡數、說明、傷害公式、地圖連通、確定性、兩角色各 60 局貪心機器人整局跑完）。

## 玩法（使用者 2026-12-14 定）
- 3 幕 × 12 層；兩個角色：鹽酥雞師傅＋珍奶店員；每進一個房間自動存檔。
- 主排行榜：pg-board `cardtower`＝一般爬塔（每局隨機）一局的分數，越高越好。pg_games 列：`('cardtower', 1, 3000, false, 60)`（待主 session 套用）。
- 今日固定種子（`daily-日期`，兩角色同一張地圖）是支線：結算 `PGBoard.submitDaily` 上 `cardtower_d` 小榜（只有當天開的局才送）。pg_games 列：`('cardtower_d', 1, 3000, false, 60)`（待主 session 套用）。
