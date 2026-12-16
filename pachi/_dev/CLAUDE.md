# 夜市彈珠台（pachi）
網址 https://playgroundtw.com/pachi/

## 檔案
- `core.js`：物理（釘子碰撞、圓弧頂、發射道）、計分、獎品表、每日種子。純邏輯，測試直接跑。
- `index.html`：畫面＋操作（按住拉桿、放開發射），結算呼叫 `PGBoard.submit('pachi', 今日挑戰分數或 null, #oSub)`。
- `sw.js` 改快取清單才把 `C` 加 1。圖示：`python3 pachi/_dev/tools/make-icons.py`。
- 測試：`node pachi/_dev/test.mjs`。

## 玩法（使用者 2026-12-13 定：無限珠＋限時）
- 60 秒無限珠，發射冷卻 0.7 秒。力道太小掉回發射道不得分；甜蜜點約 75–85%（力道條變綠）。
- 收珠口：中間 300、兩側 100；底部 10/50/20/100/20/50/10。
- 獎品（自創）：500 彈珠汽水…6500 鎮店大獎，見 `PRIZES`。
- 今日挑戰種子 `pachi-台灣日期`（釘子配置一樣），隨便玩不上榜。
- localStorage：`pc.best`、`pc.dbest`；暱稱／裝置用 pg-board 共用。

## 排行榜（2026-12-14 雙榜）
自由玩→主榜 pachi；今日這台→pachi_d。主入口是自由模式，今日題是第二顆按鈕。
- 2026-12-16 優化：接 pg-juice（音效／震動／全站靜音鈕、得分 pop／float、力道不夠 shake、結算 win）、成品圖 `PGBoard.pics.pachi`、返回鈕 44px。
