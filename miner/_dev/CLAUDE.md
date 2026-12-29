# 黃金礦坑（miner）
復古 Flash「黃金礦工」玩法的原創版：角色、名字、圖都自己畫，不抄原作。畫風照那個年代：黃色上方、藍色半圓夜空、一層層的土。
- `core.js`（`MN`）：規則，世界 400×600，不碰畫面。關卡目標 `goal(n)`、物件 `KIND`（半徑、重量、價值）、道具 `ITEM`、四種礦層 `lay`。
- `app.js`：畫面、聲音、雜貨店。外殼（開始、暫停、結算）在根目錄 `pg-arcade.js`。
- 頁面由 `_dev/tools/new_game.py _dev/tools/specs/miner.json` 產生，改文字或樣式改 spec 再重跑。
- 圖示由 `window.__icon(ctx, 是否 maskable)` 畫（512×512）。
- 分數＝整局挖到的總額（`earned`，買道具不扣）。排行榜 `miner`，越高越好。
- 測試：`node miner/_dev/test.mjs`（含機器人礦工，新手中位約第 5～7 關）。
