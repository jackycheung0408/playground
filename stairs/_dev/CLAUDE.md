# 下樓梯（stairs）
復古「小朋友下樓梯」玩法的原創版：角色與圖自己畫。畫風照那個年代：黑藍岩壁、藍色石磚牆、灰色天花板尖刺、黃色分段血條、斜體黃綠階數。
- `core.js`（`ST`）：規則，世界 360×330（照原作 1.1:1），y 是畫面座標（地板往上捲）。地板種類 n 一般、s 尖刺、b 彈簧、l／r 輸送帶、f 翻板；連續壞地板最多 2 塊。速度 `speed(階)`。
- `app.js`：畫面與操作（按住左半／右半）。外殼在根目錄 `pg-arcade.js`；頁面由 `_dev/tools/new_game.py _dev/tools/specs/stairs.json` 產生；圖示 `window.__icon`。
- 分數＝下到幾階（每 5 塊地板一階，GAP×PER）。排行榜 `stairs`，越高越好。
- 測試：`node stairs/_dev/test.mjs`（含機器人，印出死因分布）。
- 和原作的對照、量法、還沒查到的項目在 `parity.md`；改數值先看那份。
