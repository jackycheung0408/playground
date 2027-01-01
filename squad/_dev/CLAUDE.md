# 路人戰隊（squad）
網址 https://playgroundtw.com/squad/ 。致敬 2003 年前後的 Flash 小遊戲「無個性戰隊」（使用者 2026-12-29 指定）；**只借玩法骨架**（三人輪流上場、限時打魔王、連按兩下換人放終結技、魔王變大後開機器人），角色、魔王、畫面、招式、名字都是原創，不要換成原作的。

- `core.js`：規則，固定 1/60 秒，不碰畫面、可重現（`SQ.newGame／step`）。數字都在檔頭的表：`HEROES`、`SP`（九招）、`FOES`、`STAGES`（七關）、`MV`（魔王招）、`GM`（巨大魔王招）。
- **畫風是寫實插畫風**（使用者 2027-01-02 定，取代 2026-12-29 的舊 Flash 平塗風）：和街頭小英雄同一套，全用程式畫、沒有圖檔。頁面不要再接 `pg-pixel.css`。
- `art.js`：舊的平塗畫法，只剩共用小工具（`at／el／txt／h`）還在用；人物、背景都被下面兩個檔蓋掉，載入順序 art → real → scene → app。
- `real.js`：三個路人、四種雜兵、七隻魔王、公車機器人、飛行物、火花。姿勢仍是「給手腳目標點」，加動作只要加一組目標點。材質用 `mat(色)`，立體塊用 `P／B／C`。
- `scene.js`：七關街景（公寓、店面、玻璃大樓三種，配不同天色）＋巨大戰的縮小城市。圖磚寬 720，靠邊的光和雲要用 `wr3` 接起來才沒有接縫。下一張背景由 `prep()` 在過場時先畫好（只在 intro／fin／grow／rfin／clear，玩家不能操作的時候）。
- 檢查表 `_dev/real.html`：預設看英雄和雜兵，`?p=boss`、`?p=robo`、`?stage=0`～`6`（加 `&tall=1` 看巨大戰）。圖示 `window.__icon`，跑 `node _dev/tools/icons.mjs squad <port>`。
- `app.js`：操作（左下方向盤、右下四顆鈕、鍵盤）、聲音特效、結算。`window.__sq` 是測試掛鉤。
- 階段（walk＝固定場地戰鬥員時段 22 秒，照原作，見 `_dev/parity.md`）：walk → intro → boss → stun（連按兩下換人）→ fin → grow → robo → rstun（按必殺）→ rfin → clear。
- 自由模式從第 1 關打到輸，7 關後再輪一次、敵人血 ×1.35，送 `PGBoard.submit('squad')`；選關練習不送分。沒有今日挑戰。
- 防禦：對方打到前 0.28 秒內按＝不扣血並弄暈；一直按著只剩兩成傷害。
- 平常是紅、黃、藍；彩蛋：點標題 5 下全部變灰（`sq.gray`，只換顏色）。
- localStorage：`sq.best`、`sq.open`（選關開到第幾關，0 起算）、`sq.gray`。
- 測試 `node squad/_dev/test.mjs`（`bot.mjs` 是機器人玩家，可設反應秒數和漏看機率）。改數字後看新手／熟手過關數；使用者偏好簡單一點，別調難。
- 改檔要把 index.html 的 `?v=` 和 `sw.js` 的 `C` 加 1。
- pg_games：`('squad', 1, 5000000, false, 20)`（已寫進 `_dev/supabase/pg_scores.sql`）。
- **隨機關卡＋本局狀況**（2026-12-30）：自由模式 `s.order` 打散關卡（第 1 關從前兩隻抽、最後固定加班大魔王），`s.stage` 是第幾關（難度），`SQ.sk(s)` 是哪一隻（魔王、背景）；雜兵 `s.mix` 每關重抽。`TW` 是本局狀況，`s.mul` 分數倍率，`app.js` 把上一局存 `sq.tw` 傳 `last`。改數字後跑 `node squad/_dev/twist.mjs`，各狀況中位數要在平常日 0.75～1.3 倍（測試會擋），表在 `parity.md`。
