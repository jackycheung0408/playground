# 手搖大亨（boba/）

手搖飲料店經營模擬，系統致敬 2000 年《瘋狂搖搖杯》（自由調配、4 位試喝員、隱藏配方、員工 6 能力、店面 Lv1–4、雜誌排名）。
**名稱、角色、員工、美術、對白、配方表都是原創**；不要放原作的名字、品牌（快可立）、角色或圖。研究筆記在 session 筆記資料夾的 `boba-research.md`。

## 檔案
- `index.html`：介面（HUD、斜角街口 canvas、店內 canvas、六個分頁、彈窗、標題／開店精靈、排行榜）
- `engine.js`：純邏輯（改了要把 index.html 的 `engine.js?v=N` 加一，免得瀏覽器拿到舊快取）（UMD，瀏覽器 `window.Boba`、Node `require`）。資料表＋`tick(S,分鐘)` 模擬，回傳事件給畫面做動畫
- `sw.js`：網路優先、離線用快取；**不快取 Supabase**。改了殼的檔案記得 bump `boba-vN`
- `_dev/test.mjs`：`node boba/_dev/test.mjs`（語法、隱藏配方、四地段一季模擬、排行榜前後端上限一致、PWA 檔案）
- `_dev/supabase/boba_board.sql`：一季模式總資產排行榜（`boba_submit`／`boba_board`／`boba_report`）。2026-12-09 已套用；之後再改也要先問使用者
- `_dev/tools/make-icons.py`：重畫圖示

## 平衡
- 遊戲 1 分鐘 = 110ms（1×）；打烊時夜間快轉 ×10
- 開局現金 5 萬；日結現金 < -3 萬破產
- 測試的模擬玩法（3 個配方＋公道價＋管理全開）一季要賺錢；沒菜單要賠錢。改人流、價錢、評價公式後跑測試
- 存檔 `localStorage['boba.save']`；排行榜暱稱／裝置編號用全站共用的 `pg.nick`／`pg.dev`，引擎資料結構改了要考慮舊存檔
