# 敲磚仔（brick）
80 年代打磚塊玩法的原創版。框、磚、膠囊、敵人、關卡都自己做（台灣主題），不用原作的名稱、太空船設定、膠囊字母配色。差異見 `_dev/parity.md`。
- `core.js`（`BRK`）：檔頭是 20 張磚牆（`BRMAPS`，13 欄文字圖，第 5、10、15、20 張是大牆關），後面是規則。`step(s, {px, fire}, dt)`；球分小步走、x／y 分開判定。`landX` 預測落點。
- `app.js`：畫面與操作（拖曳照位移、點一下發球、滑鼠、鍵盤）。外殼 `pg-arcade.js`；頁面由 `_dev/tools/new_game.py _dev/tools/specs/brick.json` 產生；封面 `_dev/covers/brick.js`。
- 隨機：`pick` 決定每關用哪張（第 1 關簡單池、每 5 關大牆、約 1/3 用 `gen` 隨機對稱磚牆，`valid` 檢查銅磚不圍死）；`TW` 是本局狀況，`newGame({seed, last})` 抽、不連續同一種（上一局由 app 存 `brick.tw`）。比例表在 `_dev/parity.md`。
- 模式：自由模式，分數上排行榜 `brick`。
- 測試：`node brick/_dev/test.mjs`（地圖、發球、角度、高速不穿、防卡死、膠囊、機器人新手 30 局／熟手）。
