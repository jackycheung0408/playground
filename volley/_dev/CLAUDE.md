# 胖胖打排球（volley）
復古「對打排球」玩法的原創版：胖柴對胖貓、海灘球，都自己畫，不要做成原作的角色。物理與流程照 1997 原作對照過，表在 `_dev/parity.md`，改數字前先看。
- `core.js`（`VB`）：規則，世界 432×304，以「格」為單位（每秒 25 格，得分後慢動作每秒 5 格；`s.fdt` 是這一格的秒數）。輸入 `{x, y, hit}`：y=-1 跳／往上殺、1 往下殺；hit 在空中＝殺球、在地上配左右＝飛撲。流程 `ph`：start → play → slow → fade → ready；結束 end。`ai(s,i,lv)` 回傳輸入。
- `app.js`：畫面與操作（八方向圓盤＋殺＋跳），在兩格之間內插畫。外殼 `pg-arcade.js`；頁面由 `_dev/tools/new_game.py _dev/tools/specs/volley.json` 產生；圖示 `window.__icon`。
- 模式：free 掉 5 球結束、比得分（上排行榜 `volley`）；15 對電腦打到 15；2p 兩人同機。後兩種不上榜。
- 測試：`node volley/_dev/test.mjs`（格數物理、飛撲、六種殺球、電腦互打勝率）。
