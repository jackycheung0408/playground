# 屋頂跑酷（parkour）
網址 https://jackycheung0408.github.io/playground/parkour/

## 檔案
- `core.js`：全部邏輯（固定步長 1/120 秒、1 公尺＝20px）。`newState(seed)`、`step(s,{j,d})`、`dist(s)`、`clone(s)`。地形 `gen()` 一棟一棟往前接，種子放 `s.rs`（mulberry32）所以整個 state 可複製、可重現。
- `app.js`：畫面（夜景剪影、兩層視差、霓虹招牌）、操作、存檔、排行榜。`window.__pk` 是測試掛鉤。
- `sw.js` 改快取清單才把 `C` 加 1。圖示 `python3 parkour/_dev/tools/make-icons.py`。
- 測試：`node parkour/_dev/test.mjs [公尺]`（預設 3000）：手感單元測試＋搜尋機器人在 6 個種子（含今日、某天的每日種子）都要跑到目標距離，確保地形不出死局。改地形或物理數字後一定要跑。

## 玩法（使用者 2026-12-14 定）
- 操作：右半邊點跳、按住跳更高（上升中重力 ×0.42，最多 0.24 秒）；左半邊按住滑鏟（空中＝快速下墜）。鍵盤：空白／↑ 跳、↓ 滑。
- 手感：土狼時間 0.1 秒、跳躍緩衝 0.13 秒、14px 以內的落差直接踏上去。
- 蹬牆跳：跑進比自己高的樓側面會貼牆（0.75 秒慢滑），點跳往上蹬，每面牆最多 3 次。
- 一命到底：水塔（要跳）、霓虹招牌（要滑）撞到就死、掉下去就死。護盾擋一次撞擊或救一次掉落。
- 道具：🛡護盾、🪶二段跳 10 秒、🧲磁鐵 9 秒、⏳慢動作 5 秒（速度 ×0.65）。
- 速度 290 → 640 px/s（每公尺 +0.13）。難度 d＝距離/2600m 封頂 1。
- 地形公平規則：縫寬上限 speed×(0.30+0.20d)、大縫只往下；牆高 110~210；樓寬 ≥ speed×0.85；障礙離樓頭 ≥150、離樓尾 ≥ speed×0.75、彼此間隔 ≥ speed×0.85。
- 今日地圖：種子 `hashStr('pk'+台灣日期)`，結算送 pg-board `parkour`（公尺，越遠越好）；自由跑隨機種子、不上榜（送 null）。
- 金幣是遊戲幣，只拿來買圍巾顏色。
- localStorage：`pk.best`、`pk.coins`、`pk.own`、`pk.skin`、`pk.daily`（{day,best,tries}）。
- pg_games：`('parkour', 10, 200000, false, 10)`（已寫進 `_dev/supabase/pg_scores.sql`，待主 session 套用）。
