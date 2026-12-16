# 毛孔小診所（pore）

> 正本在 playground repo 的 `pore/`；網址 https://playgroundtw.com/pore/

## 檔案
- `pore/index.html`：整個遊戲（Three.js r128 從 cdnjs 載入；音效用 WebAudio 合成）。
- `pore/sw.js`：離線用。自己的檔案網路優先、three.js 和字型先用快取、排行榜不快取。改了 index.html 不用改快取名（網路優先），改了快取清單才把 `C` 加 1。
- `pore/manifest.webmanifest`、圖示（`_dev/tools/make-icons.py` 產生）。
- `_dev/supabase/pore_daily.sql`：每日排行榜（Supabase 專案 `gerqdagicybtyilihvvm`，與其他遊戲共用）。套用要先問使用者。
- 測試：`node pore/_dev/test.mjs`（push 前 hook 會跑）。

## 規則
- 每日挑戰以**台灣時間**午夜換題：前端 `dayKey()` 用 UTC+8，SQL 用 `pore_today()`（Asia/Taipei）。種子是 `hashStr('pore-'+日期)`。
- 排行榜走全站 `pg-board.js`（雙榜，2026-12-14）：一般看診（自由模式）結算用同一個 `scoreOf` 送 `PGBoard.submit('pore', 分數, #rBoardAt, {pct,sec,rare,longest})`＝主榜；每日挑戰送 `PGBoard.submitDaily('pore', …)`＝小榜 `pore_d`。自己畫的榜已刪。header「排行榜」開主榜，每日挑戰視窗「今日題排行」開 `pore_d`。舊的 `pore_daily.sql` 只剩 `pore_sane` 給測試對公式。
- **改計分公式（`scoreOf`）要一起改 SQL 的 `pore_sane`**，測試會抓。
- 暱稱／裝置 id 用全站 `pg.nick`／`pg.dev`（舊 `pc.nick`／`pc.dev` 開頁時自動搬過去）。
- localStorage：`pc.settings`、`pc.album`、`pc.dex`、`pc.daily`、`pc.nick`、`pc.dev`。
- 回覆用繁體中文，簡短。
- **手感優化**（2026-12-16）：接 `pg-juice.js`——自己的 `noise`／`tone` 遵守全站靜音、`buzz` 走 `PGJuice.buzz`、header 加靜音鈕（和音量滑桿的 master 增益連動）、稀有飄字、進度彈跳、結算音效；自己的「複製成績」鈕拿掉，改 `PGBoard.pics.pore` 成品圖（診療畫面＋分數）給共用分享鈕；header 按鈕 44px。
