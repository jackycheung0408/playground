# 物理拆樓（demolish）
網址 https://playgroundtw.com/demolish/

## 檔案
- `core.js`：純邏輯——自寫 Verlet 物理（每塊 4 角點＋6 桿、邊上探針碰撞、鄰居靜態碰撞）、接點（每個接觸面一個鉸接點，炸斷／落地撞擊 IMP 震斷）、`LV` 12 關（`sol` 是測過的解）、`daily(台灣日期)`、`evaluate`。
- `app.js`：canvas 畫面、點方塊放炸藥、引爆、結算、進度（localStorage `dm.lv`、`dm.daily`）。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 demolish/_dev/tools/make-icons.py`。
- 測試：`node demolish/_dev/test.mjs`（約 10 秒；驗每關不炸不倒、解法能過、20 種每日版都能過）。

## 玩法（使用者 2026-12-13 定：放炸藥一次引爆；12 關＋每日一關）
- 點方塊放炸藥（數量有限），引爆後物理模擬。過關：瓦礫 ≥90% 在黃框、最高點 ≤ 原樓高 6 成（限高線）、沒碰到隔壁。
- 分數：500＋黃框%×500＋剩炸藥×300＋全進框 200。三星＝用量 ≤ par。
- 每日一關：12 關＋8 個測過的鏡像版（`MIR_OK`）依日期挑。改物理參數後要重跑測試，鏡像版若失敗要從 `MIR_OK` 拿掉。
- **限時連解（主按鈕，2026-12-14 定）**：4 分鐘（`RUSH_T`）內拆成功幾棟＝分數，跳過扣 20 秒（`RUSH_SKIP`），失敗可重試同一棟（時間照跑）。第 n 棟用 `rushPick`：從 LV[c-2..c]（c＝min(11,n)）隨機挑、`MIR_OK` 的可隨機鏡像。物理即時找解太慢，所以只出這 20 種測過的變體，測試用對應解法實跑驗證。
- 排行榜：主榜 pg-board `demolish`＝連解棟數（1~200，越多越好，0 棟不送）；小榜 `demolish_d`＝每日一關分數（0~3000，越高越好，失敗送 null，`submitDaily`）。localStorage `dm.rush`。

- 優化（2026-12-16）：接 `pg-juice.js`（音效／震動／靜音走全站 `pg.mute`，畫面左右上角有靜音鈕）、過關／失敗／連解回饋、`PGBoard.pics.demolish` 成品圖（共用分享鈕）、「← 回 Playground」、按鈕 ≥44px。
