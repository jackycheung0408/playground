# 撞飛阿飛（fly）
復古「撞飛比距離」玩法的原創版：角色都自己畫。畫風照那個年代：亮藍天、綠樹、放射狀黃橘爆炸底、斜體大字。
- `core.js`（`FY`）：規則。x 往右、h 離地高度，40px＝1 公尺。流程 angle→power→run→fly→stop，全部一顆鈕 `press`：往下掉時＝往上撞（`ups`，最多 3 次），往上飛時＝往下衝（`meter` 滿 100）。路人效果在 `meet`；大力士（200 公尺後才出現）接住就結束，只有往下衝撞得開。
- `app.js`：畫面、聲音；鏡頭會依高度拉遠，看不到地面時下方出現路人預告列。天空每 900 公尺換白天／黃昏／夜晚。
- 外殼在根目錄 `pg-arcade.js`；頁面由 `_dev/tools/new_game.py _dev/tools/specs/fly.json` 產生；圖示 `window.__icon`。
- 分數＝公尺，排行榜 `fly`，越高越好。測試：`node fly/_dev/test.mjs`（含機器人）。
