# 騎樓停機車（parking）
網址 https://jackycheung0408.github.io/playground/parking/

## 檔案
- `core.js`：規則（5×7 騎樓格、滑動範圍、BFS 最少步數、關卡／每日產生器），純邏輯，測試直接跑。
- `app.js`：canvas 畫面、拖曳、復原／重來／提示、選關、存檔、排行榜。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 parking/_dev/tools/make-icons.py`。
- 測試：`node parking/_dev/test.mjs`（30 關＋每日都有解、沒重疊、照提示走步數＝最少、每日可重現、難度遞增）。約 20 秒。

## 玩法（使用者 2026-12-13 定）
- 拖車子沿車身前後滑（滑多格算 1 步），把紅色「我」的機車倒進上方 P 格。推到底會頂到旁車，旁車晃一下＋震動，不會穿過。
- 障礙：機車（1×2）、三輪貨車（1×3，第 7 關起）、柱子（不能動，第 5 關起）。
- 30 關（種子 `parking-L<n>`）＋每日一題（種子 `parking-台灣日期`）。產生器每題都用 BFS 驗證有解，記下最少步數。
- 星數：最少步 ★3、多 3 步內 ★2、其餘 ★1。復原也算一步（避免刷分）。提示＝BFS 第一步。

## 規則
- localStorage：`pk.cur`、`pk.stars`、`pk.daily`；暱稱／裝置共用 `pg.nick`／`pg.dev`。
- 排行榜：pg-board.js，每日一題結算 `PGBoard.submit('parking', 步數, #oSub)`，步數越少越好（1–500）。關卡模式不上榜。
