# 捷運擠車廂（metro）

> 網址 https://playgroundtw.com/metro/

## 檔案
- `metro/index.html`：整個遊戲（2D Canvas、WebAudio）。`<script id="core">` 是規則核心，**不能碰 DOM**，測試直接拿來跑。
- `metro/sw.js`：離線用，網路優先。改快取清單才把 `C` 加 1。
- `_dev/tools/make-icons.py`：產生圖示。`_dev/games-entry.json`：給首頁的條目。
- 測試：`node metro/_dev/test.mjs`

## 玩法（使用者定案）
- 30 秒，把月台乘客拖進車廂；乘客是圓的組合（`KINDS`），會互推、會轉；太擠會從門口被擠出來。車內的人也能拖。
- 剩 6 秒嗶嗶；0 秒關門：整個人（含行李）在車內才得分，碰到門線＝夾到，−15。
- 分數＝乘客分＋max(0, 乘載率−50)×4−夾到×15，最低 0。乘載率＝面積÷(可用地板×0.8)，可以超過 100%。
- 每日班車：種子 `hashStr('metro-'+台灣日期)`，決定車廂障礙（`CARS`）與 80 人名單。**改 `KINDS`／`CARS`／`makeRun` 會換掉當天的班車。**

## 規則
- 只存本機：`mt.best`、`mt.daily`（{d,best}）、`mt.mute`。沒有排行榜、不碰 Supabase。
- 路線、站名全部虛構，不能用真實捷運公司的名稱或商標。

## 排行榜（2026-12-14 雙榜）
隨機班車→主榜 metro；今日班車→metro_d。主入口是自由模式，今日題是第二顆按鈕。
- 2026-12-16 優化：靜音接 `PGJuice`（`mt.mute` 不再用）、震動走 `PGJuice.buzz`、結算分數彈跳、成品圖 `PGBoard.pics.metro`（車廂畫面＋分數）、自製分享鈕拿掉改用共用鈕。
- **自由模式劇本**（2026-12-30）：核心 `TWISTS`／`pickTwist`；`new Game(seed,{last})` 才會抽劇本（約 1/4 平常日、不連續重複，上一個存 `mt.twist`），`new Game(seed)`＝今日挑戰，路徑與 main 完全一樣（測試會跟 `origin/main` 比 30 天）。劇本只改乘客比重 `w`、單項分數倍數 `p`、身材 `rs`。公平度 `FAIR=1 node metro/_dev/test.mjs`（約 7 分鐘），數字在 `_dev/twist.md`。
