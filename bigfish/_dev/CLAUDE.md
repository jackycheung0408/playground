# 海底大胃王（bigfish）
復古「大魚吃小魚」（Feeding Frenzy 2004）玩法的原創版。對照表 `_dev/parity.md`。
- `core.js`（`BF`）：規則。世界＝畫面 px，上方 `top` 是介面高度。自己 3 級（半徑 18/28/42），魚 4 級（11/21/34/58，第 4 級大鯊永遠吃不下）。成長條 `goal(lv)=14+8lv`，30%／65% 變大，滿了過關（新關回最小、+1 命、+200×關數）。連吃 6＝2X、12＝3X，2.2 秒沒吃會掉。衝刺 0.38 秒、冷卻 1.6 秒。第 3 關起水母（電麻 1.4 秒）、水雷（扣命）、大鯊。
- `app.js`：畫面、觸控（拖＝游、快點＝衝刺）、聲音、上方介面（照原作排法）、`window.__icon`。
- 頁面：`python3 _dev/tools/new_game.py _dev/tools/specs/bigfish.json --page`（登記由主對話做）。
- 分數排行榜 `bigfish`，越高越好。測試 `node bigfish/_dev/test.mjs`（機器人：新手中位約第 3～4 關，熟手約第 5 關）。
