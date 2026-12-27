# 夜市攤販（stall）
網址 https://playgroundtw.com/stall/

使用者 2026-12-28 定：**食物類的小遊戲全部併成這一款，之後同類的直接併進來，不用再逐款問。** 一款遊戲、好幾個攤位輪流做，客人排隊點單。

## 檔案
- `core.js` 純規則：`FOODS`（每道菜的步驟）、客人、計分、每晚目標。`art.js` 像素圖（`ART.big` 工作檯大圖、`ing` 料、`food` 成品、`person` 客人）。`app.js` 畫面和手勢。
- 測試 `node stall/_dev/test.mjs`（含三種手藝的機器人開攤）。`_dev/sheet.js` 把所有圖排出來看；`_dev/bot.js` 在網頁上用觸控事件自動打。

## 玩法
- 步驟只有六種：stop 火候到金色點一下、hold 按住倒到線、swipe 照箭頭撥、shake 左右搖、circle 繞圈、pick 照單選料。每樣小吃 1～3 步。
- 自由模式：每晚 75 秒，第 1 晚兩攤，之後每晚多一攤（共 11），營收到 `target(night)` 才有下一晚；分數＝總營收，送 `stall`。今日挑戰：全攤位 2 分鐘、同一天客人一樣，送 `stall_d`。
- 收錢＝原價×(0.4+0.6×品質)＋等待小費，連續「讚」每位 +10%（最多 50%）。
- 加新小吃：`FOODS` 加一筆（新料加到 `art.js` 的 `ING`）、`ART.food` 和 `ART.big` 各加一段。

## 併進來的遊戲
- 11 款原版（eggcake shake pancake breakfast shrimp stirfry apple bento betel zongzi boba）資料夾、網址、存檔、排行榜都保留，`games.json` 標 `"in":"stall"`：首頁不單獨列，從「單攤小遊戲」進去；搜尋靠 `stall` 的 `kw`；最近玩過和收藏由首頁轉到 stall。鹽酥雞炸鍋之前已下架，這裡重做成一攤。
- 小吃爬塔、爆米花大亂鬥、夜市攻城戰只是食物外皮，是打怪／對戰，沒有併。
- 排行榜 pg_games 的 `stall`、`stall_d` SQL **待套用**（先問使用者）；沒套用前送分會失敗，遊戲照常。
- localStorage：`st.best`、`st.daily`、`st.learned`（看過哪些手勢示範）。
