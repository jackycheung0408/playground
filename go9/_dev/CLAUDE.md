# 迷你圍棋（go9）
網址 https://playgroundtw.com/go9/

## 檔案
- `core.js`：規則（提子、簡單劫、自殺禁手、中國數子＋貼 7）、MCTS（UCT＋RAVE，隨機對局有「提一氣子」與「不自打吃」啟發）、死子判定（終局隨機下 120 次）、吃子題解題器 `canKill/defends/bestDefense/solutions`。
- `puzzles.js`：吃子題庫，`node go9/_dev/tools/gen-puzzles.mjs [seed] > go9/puzzles.js` 自動產生（隨機角落局面，正解唯一、2/3/4 手內吃到）。測試會逐題重驗。
- `app.js`：畫面；模式 play／pz（每日或練習）／tut（5 步教學）。對局存 `go9.save`，可繼續。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 go9/_dev/tools/make-icons.py`。
- 測試：`node go9/_dev/test.mjs`。

## 玩法（使用者 2026-12-13 定）
- 首次先 5 步教學（提子、禁手、打劫、吃子題、數子）→ 簡單 AI。玩家執黑。難度＝模擬次數：簡單 400（35% 選次佳）、普通 1500、困難 4000。
- 排行榜：pg-board `go9`＝今日 3 題（入門／中等／進階各一）總秒數×10，錯一次或提示 +30 秒，越少越好（50~36000）。
- 解題器候選點限目標群附近，不保證全盤正確；題庫只出「吃掉 ▲ 白子」類。
- 雙榜（2026-12-14）：「隨機 3 題」（入門／中等／進階各一，隨機抽）上主榜 `go9`（主按鈕）；「今日 3 題」上小榜 `go9_d`。個人最佳存 `dbest.free`。
