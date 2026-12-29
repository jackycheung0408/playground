# 胖胖打排球（volley）
復古「對打排球」玩法的原創版：胖柴對胖貓、海灘球，都自己畫，不要做成原作的角色。
- `core.js`（`VB`）：規則，世界 432×304。`press` 一顆鈕（地上跳、空中殺球），殺球方向看按住的方向（往前平抽、往後高吊、不按下扣）。`ai` 電腦、`level` 自由模式越後面越強。
- `app.js`：畫面與操作。外殼在根目錄 `pg-arcade.js`；頁面由 `_dev/tools/new_game.py _dev/tools/specs/volley.json` 產生；圖示 `window.__icon`。
- 模式：free 掉 5 球結束、比得分（上排行榜 `volley`）；15 對電腦打到 15；2p 兩人同機。後兩種不上榜。
- 測試：`node volley/_dev/test.mjs`（含電腦互打的勝率）。
