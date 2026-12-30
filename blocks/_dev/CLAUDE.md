# 拼花磚（blocks）
經典落下方塊玩法的原創版，主題是台灣老房子的復古花磚。外觀、名稱、配色對應、音樂一律不比照原作（受保護），原作名只放在 spec 的 `kw`。差異寫在 `_dev/parity.md`。
- `core.js`（`BK`）：規則，10×18（另 4 排藏起來）。`move`／`rotate`（SRS 踢牆）／`hard`／`hold`／`tick(s, dt)`，`s.soft` 加速；`plan(s, noise)` 是機器人。
- `app.js`：畫面與操作（手勢＋按鈕＋鍵盤 DAS）。外殼 `pg-arcade.js`；頁面由 `_dev/tools/new_game.py _dev/tools/specs/blocks.json` 產生；圖示 `window.__icon`；封面 `_dev/covers/blocks.js`。
- 模式：自由模式，分數上排行榜 `blocks`。
- 測試：`node blocks/_dev/test.mjs`（洗牌、計分、升級、暫存、踢牆、落地延遲、機器人新手／熟手）。
