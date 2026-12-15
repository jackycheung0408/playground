# 寶石地城（gemrpg）
3 消 RPG，roguelike 一局制。`core.js` 純邏輯（7×7 盤、連鎖、戰鬥、敵人意圖、獎勵、分數），`app.js` 畫面（DOM 盤、滑動或點兩下交換、動畫）。
- 寶石：r 攻擊（被格擋吃）、b 護盾（每回合減半）、g 補血、y 集氣（上限 12）、p 魔法（穿透）、k 骷髏（敵 3／我 2 每顆）。連鎖每層 +25%，4 連多一顆威力，5 連再動一次。
- 一步＝一回合，之後敵人照 `pat` 循環行動（畫面顯示意圖）。12 層，每 4 層魔王（石像魔、雙頭龍、深淵之王）。
- 職業 knight／mage／rogue 各 2 技能；層間挑 1/3：升級（`UPS`）或遺物（`RELICS`，魔王層 3 選遺物）。
- 分數 `score()`：通過層×1000，通關再＋3000＋剩血×20；死掉加當層敵人扣血比例×700。pg-board `gemrpg`，越高越好，pg_games `('gemrpg', 0, 30000, false, 10)` 待套用。
- 平衡：test.mjs 的貪婪機器人平均到第 6 層左右、偶爾通關；改數值後看這個數字。
- 測試 `node gemrpg/_dev/test.mjs`；掛鉤 `window.__gr`（`__grFast=true` 關動畫）。圖示 `python3 gemrpg/_dev/tools/make-icons.py`。
- 手感（2026-12-15）：接 `../pg-juice.js`（連鎖音階越疊越高、受擊晃畫面＋震動、敵人出招前撲／被打閃白／死亡旋轉縮小、魔王登場放大＋低音、頂列靜音鈕）。盤面 `#board` 要 `min-height:0;overflow:hidden`，不然 emoji 撐高格子、375×667 技能鈕會被擠出畫面。
- 冒險紀錄圖 `pic.js`（`GRPic.draw(st, kills, score)`，1080×1350）：職業、倒在哪層／通關、12 層進度、打倒的敵人、遺物、分數；掛 `PGBoard.pics.gemrpg` 給「曬成品圖」。`kills` 在 app.js 的 `reward()` 記。
- UI 檢查（2026-12-15）：按鈕 ≥44px、字 ≥14px；盤面大小由 app.js 的 `fit()` 用剩下高度算（320×568 也不用捲），矮螢幕藏技能說明；結算主按鈕放在排行榜上面。
