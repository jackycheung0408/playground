# 抽籤擲骰（pick）
網址 https://playgroundtw.com/pick/ ；測試 `node pick/_dev/test.mjs`

- 2026-12-29 使用者同意併成一款：擲骰子、抽籤機。這兩款沒載 pg-board.js，返回連結直接寫在頁面。合輯點選頁，點了直接進原本的遊戲；清單由 `../pg-hub.js` 從 `games.json` 的 `"in":"pick"` 產生。
- 同類新遊戲一律併進來：標 `in`、名字加進這款的 `kw`、加進 `pg-board.js` 的 `HUBS`（返回連結會自動改成回抽籤擲骰）。
- 各款資料夾、網址、紀錄、排行榜照舊；這頁沒有分數、不接排行榜。
