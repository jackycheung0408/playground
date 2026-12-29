# 路人戰隊（squad）
網址 https://playgroundtw.com/squad/ 。致敬 2003 年前後的 Flash 小遊戲「無個性戰隊」（使用者 2026-12-29 指定）；**只借玩法骨架**（三人輪流上場、限時打魔王、連按兩下換人放終結技、魔王變大後開機器人），角色、魔王、畫面、招式、名字都是原創，不要換成原作的。

- `core.js`：規則，固定 1/60 秒，不碰畫面、可重現（`SQ.newGame／step`）。數字都在檔頭的表：`HEROES`、`SP`（九招）、`FOES`、`STAGES`（七關）、`MV`（魔王招）、`GM`（巨大魔王招）。
- `art.js`：全部向量圖（`SQArt`），沒有圖檔、不做低解析像素。
- `app.js`：操作（左下方向盤、右下四顆鈕、鍵盤）、聲音特效、結算。`window.__sq` 是測試掛鉤。
- 階段：walk → intro → boss → stun（連按兩下換人）→ fin → grow → robo → rstun（按必殺）→ rfin → clear。
- 自由模式從第 1 關打到輸，7 關後再輪一次、敵人血 ×1.35，送 `PGBoard.submit('squad')`；選關練習不送分。沒有今日挑戰。
- 防禦：對方打到前 0.28 秒內按＝不扣血並弄暈；一直按著只剩兩成傷害。
- 彩蛋：點標題 5 下變成有顏色的「有個性版」（`sq.viv`，只換顏色）。
- localStorage：`sq.best`、`sq.open`（選關開到第幾關，0 起算）、`sq.viv`。
- 測試 `node squad/_dev/test.mjs`（`bot.mjs` 是機器人玩家，可設反應秒數和漏看機率）。改數字後看新手／熟手過關數；使用者偏好簡單一點，別調難。
- 改檔要把 index.html 的 `?v=` 和 `sw.js` 的 `C` 加 1。
- pg_games：`('squad', 1, 5000000, false, 20)`（已寫進 `_dev/supabase/pg_scores.sql`）。
