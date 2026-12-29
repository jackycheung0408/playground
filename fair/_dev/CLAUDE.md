# 夜市遊戲攤（fair）
網址 https://playgroundtw.com/fair/ ；測試 `node fair/_dev/test.mjs`

- 2026-12-29 使用者要求併成一攤：撈撈樂、射氣球、套圈圈、夾娃娃機、彈珠台。合輯點選頁，點了直接進原本的遊戲；清單由 `../pg-hub.js` 從 `games.json` 的 `"in":"fair"` 產生。
- 同類新遊戲一律併進來：標 `in`、名字加進這款的 `kw`、加進 `pg-board.js` 的 `HUBS`（返回連結會自動改成回夜市遊戲攤）。
- 各款資料夾、網址、紀錄、排行榜照舊；這頁沒有分數、不接排行榜。
