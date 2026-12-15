# 騎樓停機車（parking）
網址 https://playgroundtw.com/parking/

## 檔案
- `core.js`：規則（5×7 騎樓格、滑動範圍、BFS 最少步數、關卡／每日產生器），純邏輯，測試直接跑。
- `app.js`：canvas 畫面、拖曳、復原／重來／提示、選關、存檔、排行榜。
- `pic.js`：連解結算成品圖（騎樓停滿你停好的車＋`PK.verdict` 評語），掛 `PGBoard.pics.parking`＝「曬成品圖」。
- 手感接 `../pg-juice.js`（拿車 tap、移動 put、頂車低音、停好 good／完美 coin、跳過 bad、最後 10 秒 tick、靜音鈕在選關旁）。
- UI（2026-12-15）：按鈕都 ≥44px、說明字 14px、320px 寬時分頁縮字不換行；結算主按鈕排在分數圖下面（flex order），排行榜區在後。
- 截圖：`_dev/shot.html`（遊玩＋結算）、`_dev/shot2.html`（375／320 兩尺寸） 用 headless Chrome（`--allow-file-access-from-files`）截遊玩中＋結算合成圖。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 parking/_dev/tools/make-icons.py`。
- 測試：`node parking/_dev/test.mjs`（30 關＋每日都有解、沒重疊、照提示走步數＝最少、每日可重現、難度遞增）。約 20 秒。

## 玩法（使用者 2026-12-13 定）
- 拖車子沿車身前後滑（滑多格算 1 步），把紅色「我」的機車倒進上方 P 格。推到底會頂到旁車，旁車晃一下＋震動，不會穿過。
- 障礙：機車（1×2）、三輪貨車（1×3，第 7 關起）、柱子（不能動，第 5 關起）。
- 30 關（種子 `parking-L<n>`）＋每日一題（種子 `parking-台灣日期`）。產生器每題都用 BFS 驗證有解，記下最少步數。
- 星數：最少步 ★3、多 3 步內 ★2、其餘 ★1。復原也算一步（避免刷分）。提示＝BFS 第一步。

## 規則
- localStorage：`pk.cur`、`pk.stars`、`pk.daily`；暱稱／裝置共用 `pg.nick`／`pg.dev`。
- **限時連解（主榜，2026-12-14）**：4 分鐘（`PK.RUSH_SEC`）內停好幾台＝分數，跳過扣 20 秒（`SKIP_SEC`），`PK.rush` 出隨機題。
- **完美停車（2026-12-15）**：連解用最少步停好＝完美 +5 秒（`PERFECT_SEC`）、連續完美累積 🔥連擊；每停 5 台（`BONUS_EVERY`）再 +10 秒（`BONUS_SEC`）。停好有入庫動畫＋飄字。
- 排行榜（雙榜）：主榜 pg-board `parking`＝連解台數（1–200，越多越好，0 送 null）；小榜 `parking_d`＝每日一題步數（1–500，越少越好，`submitDaily`）。關卡模式不上榜。
