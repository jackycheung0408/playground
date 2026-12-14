# 寶石地城（gemrpg）
3 消 RPG，roguelike 一局制。`core.js` 純邏輯（7×7 盤、連鎖、戰鬥、敵人意圖、獎勵、分數），`app.js` 畫面（DOM 盤、滑動或點兩下交換、動畫）。
- 寶石：r 攻擊（被格擋吃）、b 護盾（每回合減半）、g 補血、y 集氣（上限 12）、p 魔法（穿透）、k 骷髏（敵 3／我 2 每顆）。連鎖每層 +25%，4 連多一顆威力，5 連再動一次。
- 一步＝一回合，之後敵人照 `pat` 循環行動（畫面顯示意圖）。12 層，每 4 層魔王（石像魔、雙頭龍、深淵之王）。
- 職業 knight／mage／rogue 各 2 技能；層間挑 1/3：升級（`UPS`）或遺物（`RELICS`，魔王層 3 選遺物）。
- 分數 `score()`：通過層×1000，通關再＋3000＋剩血×20；死掉加當層敵人扣血比例×700。pg-board `gemrpg`，越高越好，pg_games `('gemrpg', 0, 30000, false, 10)` 待套用。
- 平衡：test.mjs 的貪婪機器人平均到第 6 層左右、偶爾通關；改數值後看這個數字。
- 測試 `node gemrpg/_dev/test.mjs`；掛鉤 `window.__gr`（`__grFast=true` 關動畫）。圖示 `python3 gemrpg/_dev/tools/make-icons.py`。
