# 剉冰堆山（shaveice）
網址 https://playgroundtw.com/shaveice/

## 檔案
- `core.js`：純邏輯——60 欄沙堆（坡度 ≤2 會滑、碗外掉地）、`stats` 算重心與搖晃度 risk（越高越不能歪、>48 格太高）、`collapse`、配料／煉乳、`score`。
- `app.js`：canvas、左右滑移動刨冰機、40 秒堆冰＋15 秒配料、結算。測試鉤 `window.__si`。
- `pic.js`：成品圖（1080×1350，結算直接顯示、「曬成品圖」按鈕分享）。歪斜、散冰、表情都由碗的資料算；名字和奧客評論在 `core.js` 的 `verdict`。掛在 `PGBoard.pics.shaveice`，別款要做成品圖照這個接。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 shaveice/_dev/tools/make-icons.py`。
- 測試：`node shaveice/_dev/test.mjs`。

## 玩法（使用者 2026-12-13 定）
- 冰持續落下，手指左右滑控落點；risk ≥1 塌掉一半、扣 40 分。
- 分數＝高度×10＋置中加分＋配料（每個 15，3 種 +60、4 種再 +40，最多 16 個）＋煉乳覆蓋 120。
- 排行榜：pg-board `shaveice`，0~2000，越高越好。沒有每日題（每碗本來就無隨機題目），本身就是自由主榜，雙榜改造不用動。localStorage `si.best`。
