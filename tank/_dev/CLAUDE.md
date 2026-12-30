# 鐵殼小隊（tank）
紅白機坦克大戰（Battle City）玩法的原創版：坦克、旗台、地圖都自己設計。對照表 `_dev/parity.md`。
- `core.js`（`TK`）：檔頭是 20 張地圖 `TK_MAPS`（13×13 字元：B 磚、L/R/U/D 半磚、S 鋼、W 水、T 草、I 冰），後面是規則。地形 52×52 小格（4px）。坦克 16×16、轉彎對齊 8px、我方子彈數依星星等級。
- `app.js`：畫面（灰框、黑場地、右側資訊欄）、觸控（左半邊拖＝方向、右半邊＝開火）、結算表。外殼 `../pg-arcade.js`。
- 頁面由 `_dev/tools/new_game.py _dev/tools/specs/tank.json` 產生。
- 分數＝打倒敵車＋道具 500，排行榜 `tank`，越高越好。
- 測試：`node tank/_dev/test.mjs`（規則＋機器人，新手中位約第 3 關、熟手約第 4 關；含 7 種狀況各 40 局公平檢查，約 20 秒）。
- 每局隨機：`newGame({ seed, last })` 抽地圖順序（`nextMap`）、翻轉與換地形（`makeGrid`，`reach` 保證不封路）、敵車比例與閃紅位置（`mixRoster`）、本局狀況 `TWISTS`（倍率與機器人數字在 parity.md）。上次狀況由 app.js 存 `tank.twist`。
- 沒做：雙人、地圖編輯器。
