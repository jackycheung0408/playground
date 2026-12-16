# 拜月老求籤（yuelao）
網址 https://playgroundtw.com/yuelao/

## 檔案
- `core.js`：純邏輯——20 首自創籤詩（5 類×4）、擲筊判定 `judge(力道, 角度)`、`roll` 機率、每日籤 `dailyPoem(類, 台灣日期)`。
- `app.js`：canvas 畫面、往上滑／甩手機（DeviceMotion，iOS 要按鈕授權）擲筊、抽籤卡、存檔、排行榜。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 yuelao/_dev/tools/make-icons.py`。
- 測試：`node yuelao/_dev/test.mjs`。

## 玩法（使用者 2026-12-13 定）
- 先選問題類別（求良緣／曖昧中／穩定交往／婚姻家庭／復合放下），可填名字稟報。
- 往上滑（速度＝力道、左右偏＝角度）或甩手機。太輕／太大力／太歪不算一次。力道適中且直（≤18°）聖筊 66%，普通 50%，歪 36%。
- 連三聖筊抽籤；同一天同一類別必是同一支籤。
- 排行榜：pg-board `yuelao`，分數＝擲幾次（3~99，越少越好）。

## 規則
- localStorage：`yl.best`（今日最佳）、`yl.got`（已收籤號）、`yl.name`、`yl.motion`。
- 語氣：尊重信仰、溫馨帶點幽默；籤詩一律自創，新增要維持 7 字 4 句、附白話解。
- 2026-12-16 優化：接 pg-juice（音效／震動／全站靜音鈕；聖筊 pop、其他 shake、抽籤 win）、成品圖 `PGBoard.pics.yuelao`（籤詩卡）、拿掉自製分享鈕改共用鈕、返回鈕與小字 44px／14px。
