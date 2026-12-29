# 街頭跑酷（runner）
網址 https://playgroundtw.com/runner/ ；測試 `node runner/_dev/test.mjs`

- 2026-12-29 依「玩法相近就併」：騎車鑽車陣、追垃圾車、屋頂跑酷。合輯點選頁，點了直接進原本的遊戲；清單由 `../pg-hub.js` 從 `games.json` 的 `"in":"runner"` 產生。
- 同類新遊戲一律併進來：標 `in`、名字加進這款的 `kw`、加進 `pg-board.js` 的 `HUBS`（返回連結會自動改成回街頭跑酷）。
- 各款資料夾、網址、紀錄、排行榜照舊；這頁沒有分數、不接排行榜。
