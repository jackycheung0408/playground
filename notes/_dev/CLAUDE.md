# 補習班抄筆記（notes）
網址 https://playgroundtw.com/notes/

## 檔案
- `core.js`：純邏輯——35 句自創板書（`/` 切字卡）、誘餌字卡、`lesson(seed)` 每堂順序、`stay` 板書停留秒數、計分。
- `app.js`：DOM 畫面（黑板、筆記本、字卡）、60 秒流程、排行榜。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 notes/_dev/tools/make-icons.py`。測試：`node notes/_dev/test.mjs`。

## 玩法（使用者 2026-12-13 定）
- 板書一句出現，下方亂序字卡（含誘餌），照順序點；點錯 −15，對一張 +5，抄完加每卡 5 分＋剩餘時間獎勵。
- 黃條跑完板書被擦＝漏抄。越後面停留越短、誘餌越多。一堂 60 秒。
- 雙榜（2026-12-14）：「隨堂練習」隨機 seed＝主按鈕，上 pg-board 主榜 `notes`（0~5000，越高越好）；「今日這堂課」用日期 seed，`submitDaily` 上 `notes_d`。今日最佳只記每日題。localStorage `nt.best`。

## 手感與結算（使用者 2026-12-15 定）
- 接 `../pg-juice.js`：對卡 tap、抄完 good（連抄 ≥3 coin）、點錯／漏抄 bad＋晃黑板＋板擦掃過、最後 5 秒 tick、結算 win；HUD 左上靜音鈕。
- 連抄：連續抄完不漏不錯，句子獎勵 ×`NT.mult(combo)`（每句 +0.25，最多 ×2），點錯或漏抄歸零。
- 結算：`NT.grade()` 老師評語 5 級（甲上模範生～丁上課在睡覺）；`pic.js` 畫筆記本成品圖（漏抄紅字刪除線、評語紅章），「📸 曬筆記」分享圖檔。
