# 抽籤機（lots）
網址 https://playgroundtw.com/lots/ 。工具，不是遊戲：沒有分數、不接排行榜（不在 `pg-board.js` 的 `GAMES`，也不用加 `LINES`）。

## 檔案
- `core.js`：純邏輯——解析名單 `parse`、均勻亂數 `rnd`、還能抽的 `pool`、轉盤對位 `wheelTo`／`wheelAt`。不碰 DOM、不碰 `Math.random`。
- `app.js`：畫面、四種抽法（籤筒 stick、轉盤 wheel、紙條 slip、扭蛋 gacha）、存檔、分享圖。
- 測試 `node lots/_dev/test.mjs`；圖示 `python3 lots/_dev/tools/make-icons.py`；改了 `sw.js` 快取清單才把 `C` 加 1。

## 規則（使用者 2026-12-22 定）
- 給朋友聚會、辦公室用。第一次打開是空白輸入框；一行一個，可整串貼上（逗號、頓號、分號自動分開，行首編號去掉）。最多 100 個，重複的保留＝多一支籤。
- 按下去當下就用 `crypto` 決定結果，每個選項機率相同，動畫只負責演出；不做加權、不做分組、一次抽一個。
- 抽過不重複預設開、可關；抽完或按「全部放回」重來；改了名單內容會重新算。
- 名單只存本機（`lots.lists`、`lots.mode`、`lots.norep`），可存多份。**名單不能上傳、不能放進網址**；只分享結果圖，圖上只有抽中的那一個。
- 籤筒按住搖，也可開「搖手機」（iOS 要授權，不給就按住搖）。轉盤超過 24 個只顯示編號。
- `pg-share.js` 改版號時，`lots/index.html`、`lots/sw.js` 的 `?v=` 也要一起改（測試會擋）。
