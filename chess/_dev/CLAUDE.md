# 棋館（chess）
網址 https://playgroundtw.com/chess/ ；測試 `node chess/_dev/test.mjs`

- 2026-12-29 使用者要求併成一館：五子棋、迷你圍棋、黑白棋、跳棋、象棋。合輯點選頁，點了直接進原本的遊戲；清單由 `../pg-hub.js` 從 `games.json` 的 `"in":"chess"` 產生。
- 新的棋類一律併進來：標 `in`、名字加進這款的 `kw`、加進 `pg-board.js` 的 `HUBS`（返回連結會自動改成回棋館）。
- 各款資料夾、網址、紀錄、排行榜照舊；這頁沒有分數、不接排行榜。
