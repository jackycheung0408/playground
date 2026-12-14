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
