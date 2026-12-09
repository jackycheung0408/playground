# 毛孔小診所（pore）

> 正本在 playground repo 的 `pore/`；網址 https://jackycheung0408.github.io/playground/pore/

## 檔案
- `pore/index.html`：整個遊戲（Three.js r128 從 cdnjs 載入；音效用 WebAudio 合成）。
- `pore/sw.js`：離線用。自己的檔案網路優先、three.js 和字型先用快取、排行榜不快取。改了 index.html 不用改快取名（網路優先），改了快取清單才把 `C` 加 1。
- `pore/manifest.webmanifest`、圖示（`_dev/tools/make-icons.py` 產生）。
- `_dev/supabase/pore_daily.sql`：每日排行榜（Supabase 專案 `gerqdagicybtyilihvvm`，與其他遊戲共用）。套用要先問使用者。
- 測試：`node pore/_dev/test.mjs`（push 前 hook 會跑）。

## 規則
- 每日挑戰以**台灣時間**午夜換題：前端 `dayKey()` 用 UTC+8，SQL 用 `pore_today()`（Asia/Taipei）。種子是 `hashStr('pore-'+日期)`。
- 排行榜只走 3 個 RPC：`pore_submit`（每台裝置每天只留最高分）、`pore_board`（今天前 30＋昨日冠軍＋我的名次，不回傳 device）、`pore_report`（不同裝置檢舉 3 次自動隱藏）。前端不能直接讀寫資料表。
- **改計分公式（`scoreOf`）要一起改 SQL 的 `pore_sane`**，測試會抓。
- 暱稱最多 12 字，第一次送分時問，存在 `localStorage['pc.nick']`；裝置 id 在 `pc.dev`。
- localStorage：`pc.settings`、`pc.album`、`pc.dex`、`pc.daily`、`pc.nick`、`pc.dev`。
- 回覆用繁體中文，簡短。
