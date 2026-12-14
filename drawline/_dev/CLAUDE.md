# 畫線物理（drawline）
網址 https://playgroundtw.com/drawline/

## 檔案
- `core.js`：畫線規則（`canDraw`／`buildStroke`，間距 SP=6、半徑 LR=5）、自寫剛體物理（線＝一串圓綁成剛體，球也是；對靜態牆線段／釘子；sequential impulse 8 次、120Hz、限速防穿透）、判定（全部球在籃框 0.5 秒＝過；碰尖刺／掉出畫面／14 秒＝失敗）、`stars`、`score`。
- `levels.js`：**由 `_dev/tools/gen.js` 產生**（20 主關＋每日池），別手改。`_dev/solutions.json` 是每關的參考解（測試用，不公開）。
- `app.js`：畫面、手指畫線、模擬、進度、排行榜。`sw.js` 改快取清單才把 `C` 加 1。圖示 `python3 drawline/_dev/tools/make-icons.py`。
- 重產後用穩定度（線平移±10、轉±8° 能過幾次）重排：簡單穩的放前面、每日池只留 ≥5/16 的。
- 重產關卡：`node drawline/_dev/tools/gen.js 1000 40`（約 10 分鐘；0 筆不能過、亂數搜尋找到 ≤3 筆解才收；tier≥2 要 ≥2 筆；par＝找到的筆數、墨水＝解×1.6＋80）。物理一改，舊解可能失效 → 要重產。
- 測試：`node drawline/_dev/test.mjs`（每關、每日關用參考解實際跑過）。

## 玩法（使用者 2026-12-13 定：畫完按放球；20 關＋每日一關）
- 牆（棕）、釘子（金）、尖刺（紅，球碰到輸，線碰到沒事）、禁畫區（紅斜線）、多球。
- 三星：筆數 ≤ par；2 星 par+1；其他 1 星。
- **限時連解（主按鈕，2026-12-14 定）**：5 分鐘（`RUSH_T`）內過幾題＝分數，跳過扣 20 秒（`RUSH_SKIP`）。題庫＝20 主關＋每日池（`rushPool`），隨機左右鏡像（`mirror`）；第 n 題難度帶 min(4, n/2)，挑 tier 在 [帶-1, 帶] 的、避開出過的。物理即時找解太慢，所以靠測試把題庫每題原版＋鏡像都用參考解實跑過（重產關卡後鏡像也要過）。
- 每日一關：daily 池用 hashStr('dl'+台灣日期) 挑。
- 排行榜：主榜 pg-board `drawline`＝連解題數（1~200，越多越好，0 題不送）；小榜 `drawline_d`＝每日一關 筆數×10000＋墨水（越少越好，10000~99999，`submitDaily`）。localStorage `dl.rush`（連解最佳）。
- localStorage：`dl.prog`（各關最佳、解鎖）、`dl.daily`。
