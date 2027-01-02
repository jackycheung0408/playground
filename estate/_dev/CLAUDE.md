# 寶島地產王（estate）
復古擲骰子買地（像 1998 年前後的《大富翁4》）的原創版。對照表在 `_dev/parity.md`。
- `core.js`（`ES`）：規則，固定亂數（狀態在 `s.rs`，可存檔）。流程 pre→move→land→end；人要決定的放 `s.q`，用 `answer()` 回；電腦 `ai()` 只看公開資訊。所有錢走 `pay()`，`s.mint`／`s.burn` 記銀行進出（測試對帳）。電腦個性：旺伯愛買地、珍珠妹保守、胖老闆愛用卡；猶豫程度在 `AIW`（調難度用）。
- `maps.js`：全台灣＋六都地圖（`E.use(id)` 就地改寫 TILES 地名、GROUP 名稱、POS、PLOT；格子順序和地價全圖相同，所以平衡不變）。存檔記 `s.map`，`newGame`／`load` 會自動切；收到別人的狀態（連線）也要先 `E.use(s.map)` 並呼叫 app 的 `geo()`。新地名要在該區中文維基條目查到。
- `app.js`：斜角地圖（座標由 `maps.js` 產生）、四人資產列、日曆、小地圖、按鈕（`btns`，測試用 `__esb()` 拿座標）。開局只分單機／連線，單機選地圖或繼續上一局，一律玩到只剩一人（使用者 2027-01-02 定，不要再加短局選項）（`localStorage['es.save']`）。
- 分數：總資產每 100 元 1 分（上限 3000）＋名次 1000/400/150/0；要玩滿 10 天且沒破產。limits [1,4000,180]。
- 測試：`node estate/_dev/test.mjs`（亂玩約兩成第一、認真玩四成以上、200 局不卡死、錢對得起來，約 1 秒）。
- 節奏（2027-01-02）：經過起點可挑一塊自己的地加蓋（`s.q.k='lap'`，移動停著等回答）；過路費＝地價×(0.5＋2×層數)、物價每 4 天漲、起點薪水 2500、在地事件金額×2（2027-01-02 使用者要金額比例平衡）、起始 21000／14000。200 局模擬：合計加蓋 6.8 次、約 8% 的局有人破產、認真玩勝率 53%、亂玩 27%。
- 夜市格（`game`，4 格）：套圈圈 `ring.js`（`ESRing`），玩家 `s.q.k='ring'`、回答點數；電腦在 `core.js` 的 `ringAuto` 抽。測試 `node estate/_dev/ring.test.mjs`。
- 連線（`online.js`）：Supabase Realtime 頻道 `es:<房號>`，不用資料表。房主跑唯一一份規則，每步廣播整份狀態＋事件；客人只播放、把答案（帶題號 `qn`）傳給房主。2～4 人、空位補電腦；離線 6 秒電腦接手（回來還他）、想超過 90 秒代答一題、房主離開就結束（房主切到背景畫面也會停）。不存檔、不上榜。房間與狀態帶地圖代號 `map`（預設 `tw`，多地圖接這裡）。`core.js` 用 `s.online`；`app.js` 用 `ME` 表示自己的座位。測試 `node estate/_dev/online.test.mjs`。
- 3D（2027-01-02 上線）：`map3d.js`（ES module，three.js 在 `3d/lib/`，Kenney CC0 素材在 `3d/chars`、`3d/city`）畫地圖和角色到主畫布底下，介面仍由 `app.js` 畫；載入失敗、無 WebGL 或玩家選 2D（`es.2d`）就走原本 2D。改地圖外觀兩邊都要想到。解鎖裝扮：`es.days` 累積天數，清單在 `CHARS`／`DECO`。`d3/` 是舊試玩網址的轉址。
- 卡片（2027-01-02，仿大富翁6）：開局每人 2 張小卡（`LIGHT_CARDS`），路上最多 5 張（`s.drops`，每 3 天補），走過就撿。地圖可拖動、右上「全境」、擲骰列有「地產」表。
- 在地事件 `local.js`（`ESLocal`，走到地上三成機率，測試要 import）；3D 地標 `landmarks.js`（照地名配造型，`map3d.js` 併成一色一網格）；相遇特效在 `app.js` 的 `meet()`。
- 挑戰 `duel.js`（`ESDuel`，6 種，一天一次，`answer(s,{duel:{q,game,pick}})`，電腦偶爾也發起；測試要 import）。
- 開局選項（`money/foes/cards/infl`，`es.opt`）只有單機；改過就 `s.custom`、不上榜。不要加長短局。
- 股票（`answer(s,{stock:{k,n}})`、`s.stk`、身價含持股）、合併蓋大樓（`answer(s,{merge:{i,kind}})`、`tiles[i].big`，換主人自動失效）。挑戰演出在 `app.js` 的 `drawDuel`。
