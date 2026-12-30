# 熱炒店喊菜（stirfry）
網址 https://playgroundtw.com/stirfry/

## 檔案
- `core.js`：規則（菜單、客人點菜／簡稱／改口、炒鍋、出菜口、上菜、計分、每日種子），純邏輯。
- `app.js`：畫面、點桌聽菜→選菜喊廚房→點出菜口的菜再點桌、音效震動、存檔、排行榜。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 stirfry/_dev/tools/make-icons.py`。
- 測試：`node stirfry/_dev/test.mjs`（話拆得回單、每日可重現、記對比記錯賺多、上錯桌被念、分數上限）。

## 玩法（使用者 2026-12-13 定）
- 點亮黃框的桌子 → 客人的話只顯示一下（簡稱、改口）→ 消失後從 12 道菜按鈕選出單子 → 喊出去。
- 2 個炒鍋依序出菜到出菜口（最多 6 盤）；點菜再點桌上菜。上錯桌／沒點的菜被念 -$60；等太久走掉被念（已喊單再 -$60）。
- 一晚 180 秒，越晚客人越密、單越長、越常講簡稱和改口。分數＝營收＋小費。
- 自由模式（送主榜 `submit`）＋今日挑戰（種子 `stirfry-台灣日期`，送 `submitDaily`）。
- 自由模式每局抽一個本局狀況 `TWISTS`（2026-12-30）：`newGame(seed, tw)`，今日挑戰不給 tw＝平常日、亂數順序不變。上次的存 `sf.tw`。開局橫幅 2 秒、HUD 分數旁小字、結算標題帶名稱。數字表 `_dev/twist.md`。

## 規則
- localStorage：`sf.set`、`sf.best`、`sf.dbest`。
- 排行榜：`PGBoard.submit('stirfry', 分數|null, #oSub)`；`pg_games` 上限 30000（SQL 在根目錄 `_dev/supabase/pg_scores.sql`，套用前先問）。

## 手感（2026-12-16）
- 音效走 `PGJuice.tone`、靜音 `pg.mute`（舊 `sf.set.snd=false` 會轉進去）、震動 `PGJuice.buzz`；上對菜彈跳、被念晃桌＋飄 -$、吃飽飄小費；成品圖 `PGBoard.pics.stirfry`（結算時才設，因 pg-board 是 defer）。結算主按鈕在榜單上面；320×568 驗過（標題、遊戲、點菜面板、結算）。
