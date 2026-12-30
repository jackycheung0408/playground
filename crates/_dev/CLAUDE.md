# 廟口搬供品（crates）
推箱子玩法的原創版（台灣廟口擺供品）。名字不用原作，原作名只放 spec 的 `kw`。對照在 `parity.md`。
- `core.js`（`CR`）：規則（move／undo／restart／path／stuck）、求解器 `solve`（最少推動）、`minMoves`（小關卡最少步數）、產生器 `gen`（generator，可分段跑；反向 BFS 往回拉）、自由模式難度 `tier(t)`、計分 `points`、星數 `stars`。檔尾 `/*LEVELS*/…/*END*/` 是選關 60 關，由 `node crates/_dev/make-levels.mjs` 產生（固定種子），不要手改。
- `app.js`：畫面與操作。自由模式在背景用 `pump` 每格畫面最多算 6ms 先準備下一關。選關星數存 `localStorage['crates.stars']`；前面最多 5 關沒過。
- 分數＝自由模式總分，越高越好，排行榜 `crates`；選關不上榜。
- 測試：`node crates/_dev/test.mjs`（約 4 秒：規則、60 關有解且推動次數正確、難度往上、產生器每段 <50ms）。
