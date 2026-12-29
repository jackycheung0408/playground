# 算命館（fortune）
網址 https://playgroundtw.com/fortune/ ；測試 `node fortune/_dev/test.mjs`

- 2026-12-29 使用者要求併成一館：星座命盤、16 型人格、手相、姓名學、塔羅。合輯點選頁，點了直接進原本的遊戲；清單由 `../pg-hub.js` 從 `games.json` 的 `"in":"fortune"` 產生。
- 新的算命類一律併進來：標 `in`、名字加進這款的 `kw`、加進 `pg-board.js` 的 `HUBS`、遊戲頁的返回寫 `<a href="../fortune/">← 回算命館</a>`（這幾款沒載 pg-board.js，所以直接寫在頁面）。
- 各款資料夾、網址、紀錄照舊；這頁沒有分數、不接排行榜。拜拜求籤（`joss/`）另外一款，不併進來。
