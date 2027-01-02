# 春聯小舖（chunlian）

> 正本在 playground repo 的 `chunlian/`；網址 https://playgroundtw.com/chunlian/

## 檔案
- `chunlian/index.html`：整個遊戲（Canvas 2D；音效 WebAudio 合成；沒有外部圖片）。
  - `<script id="core">`：核心（內建字清單 `CHARSET`、字帖池 `POOL`、每日字帖 `PHRASES`／`dailyPhrase`、春聯 `PRESETS`、筆畫比對 `judge`、`Tracer`、計分 `charScore`），**不能碰 DOM**，測試直接拿來跑。
  - 第二個 `<script>`：毛筆筆觸 `brushStroke`、紅紙 `drawPaper`、排版 `makeStrip`／`makeFu`、門口 `drawDoor`、三種玩法、排行榜。
- `chunlian/hanzi.json`：內建字形與筆順（約 100 字）。改 `CHARSET` 後跑 `node chunlian/_dev/tools/build-hanzi.mjs` 重產。不在裡面的字，毛筆／楷書會即時從 jsdelivr 抓 `hanzi-writer-data`，抓不到改用文楷字型。
- `chunlian/ARPHICPL.TXT`：字形資料授權全文（必須跟著資料一起散布，不要刪）。
- `chunlian/sw.js`：離線用。自己的檔案網路優先；Google 字型、jsdelivr 字形先用快取；排行榜不快取。改了快取清單才把 `C` 加 1。
- `_dev/supabase/cl_daily.sql`：每日字帖排行榜（Supabase 專案 `gerqdagicybtyilihvvm`，與其他遊戲共用）。套用要先問使用者。
- `_dev/tools/make-icons.py`：產生圖示（用 hanzi.json 的「春」字畫）。
- 測試：`node chunlian/_dev/test.mjs`（push 前 hook 會跑）。

## 三種玩法（使用者定案）
1. **手寫春聯**：選斗方／橫批／五言／七言，一字一格寫（可開淡淡的底稿），寫完看「貼在門口」或「只看紅紙」，存圖或分享。筆畫存成 0～1 座標＋時間＋壓力（每筆另存 `sz` 筆粗），任何大小都能重畫。
   - **我的作品**（使用者選的）：寫完按「寫好了」自動存進 `cl.works`（最多 40 件、含 216×270 縮圖），手寫頁最下面可打開／刪除，打開後可再存圖、下載列印版、回去改（改完更新同一件）。寫到一半自動存草稿 `cl.draft`，回到手寫頁問「繼續上次／寫新的」；「開始寫新的一副」一定從空白開始。離開成品頁就清空手寫狀態（`m1Reset`）。
   - 筆觸＝**自動書法筆形**（使用者選的，手機沒壓力感應）：起筆一定頓、筆鋒斜放所以橫細豎粗、撇越寫越細再出鋒、捺先壓粗再出鋒、橫豎慢收會頓；速度只小幅影響粗細。粗細用滑桿＋旁邊實際大小預覽（`cl.brush`）。觸控筆仍吃壓力。
2. **選字生成**：8 組傳統春聯（含 2027 羊年）或自己打字；字體 6 種、紙 5 種、墨 3 種；可倒貼福、橫批左右方向。
- **下載列印版**（手寫與生成都有）：上聯／下聯／橫批／斗方各一張 PNG，玩家選小（18×90）／標準（26×130）／大（33×165）公分；五言對聯高度 ×0.75。解析度最高 300 dpi、每張不超過 1600 萬像素（手機畫布上限），PNG 寫入 pHYs 讓檔案帶實際尺寸。斗方的字預先轉 -45 度（貼成菱形時是正的）。手機用 `navigator.share` 一次存到相簿。
3. **寫字評分**：照字帖一筆一筆描。每字 100＝筆順與下筆 40（錯一次扣 10：筆順錯、方向反、寫太歪、按提示都算）＋準確度 60（各筆和字帖中線的平均距離）。同一筆錯 3 次自動補上、那筆 0 分。
   - **雙榜**（2026-12-14）：「自由寫」＝從 `PHRASES` 隨機抽一組 4 字，主按鈕，送 `PGBoard.submit('chunlian', 分數, 元素, {sec, miss})` 上主榜；「今日字帖」（台灣時間午夜換，13 組一輪、每輪重洗；大家同一組 4 字）送 `PGBoard.submitDaily('chunlian', …)` 上小榜 `chunlian_d`。自己挑字的練習不上榜。🏆 開 `PGBoard.open('chunlian')`。

## 筆順與授權（重要）
- 筆順／字形來自 Make Me a Hanzi（經 hanzi-writer-data），Arphic Public License，可商用、可公開。**它是大陸筆順**。
- 台灣教育部筆順網是 CC BY-NC-ND，不能轉成遊戲資料；使用者決定：**字帖池只放兩岸筆順相同的字**（`POOL`），避開艹、𠂇（左右有布）、必、火、成、門、長、馬、興等。加字前要確認兩岸筆順一致，測試會擋已知有爭議的字。
- 字體只用 SIL OFL：霞鶩文楷 TC、Cactus Classical Serif、Huninn、Iansui（Google Fonts）。日文字型（Yuji 等）缺繁體字（如「歲」），不要用。

## 規則
- 改計分（`charScore`）要一起改 SQL 的 `cl_sane`（`score <= 400 - least(40, miss*10)`），測試會抓。
- 排行榜全走根目錄 `pg-board.js`（舊的自畫榜與 `cl_submit／cl_board／cl_report` 已刪；`cl_daily.sql` 只剩歷史，`cl_sane` 的公式仍由測試對照計分）。本機最佳：`cl.daily`（今日）、`cl.best`（自由寫）。
- 暱稱／裝置用全站共用 `pg.nick`／`pg.dev`。其他 localStorage：`cl.works`、`cl.draft`、`cl.brush`、`cl.psize`、`cl.m1`、`cl.m2`、`cl.daily`、`cl.best`、`cl.streak`、`cl.snd`。
- `?test` 會關掉 SW 並掛出 `window.__cl` 給瀏覽器實測用。
- 回覆用繁體中文，簡短。

## 手感優化（2026-12-16）
- 接 `pg-juice.js`：「音效」鈕改走全站 `pg.mute`；描對一筆彈跳＋輕震、錯筆連震、每字得分飄字、結算成績圖彈跳；`PGBoard.pics.chunlian` 用成績畫布；自由寫／今日字帖用共用分享鈕，隱藏自己的「分享成績」（練習模式仍保留）。字級 13/14px、頁尾連結 44px。sw `chunlian-v4`。

## 貼門口（2027-01-02）
- 手寫按「貼到門口」時有空字會先問（`#blankOv`），全空不能貼。
- 剛寫完／評分後進成品頁有貼春聯動畫＋鞭炮（`pasteAnim`）；點畫面、存圖、分享會跳到完成圖。`drawDoor(…, true)` 只畫門口並回傳紙的位置。
- 評分成績頁「貼到我家門口」（`trPieces`）：四字當橫批、單字當斗方，兩側配 `PRESETS[0]`。
- 筆頭 `cl.tip`：毛筆／圓頭／扁頭／飛白，每一筆自己存 `st.tip`。手寫筆畫不因長度變乾（2027-01-02，使用者回報常斷筆）。
- 畫面名稱（2027-01-02 使用者：看標題要懂、備註要少）：自己寫春聯（m1）／挑字做春聯（m2）／描字比分數（m3）。說明文字一行為限。
- 毛筆筆頭（`mao`）：速度決定提按、轉折頓筆、起筆藏鋒、毛邊暈染、快速帶過露飛白。
- 解鎖（2027-01-02 使用者定：NT$60 永久、收款頁＋解鎖碼）：未解鎖時成品畫面、生成預覽、貼法示意圖、列印檔都蓋浮水印（防截圖，2027-01-02 使用者定）（`watermark`）；碼存 `cl.unlock`，RPC `cl_unlock`（`supabase/cl_unlock.sql`，一碼 3 台）。**`PAY_URL` 填好且 SQL 套用前不要推上線**。
- 手寫修邊（2027-01-02 使用者要）：`brushStroke` 非 `syn` 的筆畫自動磨掉手指抖動，轉折與頭尾保留；原始座標照存。
- 紙上放圖（`cl.deco`={src,mode}，縮到 600px、只存本機）：淡底紋／四角／鋪滿，畫在 `drawPaper` 裡。
- 筆法修飾（`cl.fix` 0～3，預設中；只有毛筆筆頭）：放開手指後，像字帖某筆的就換成楷書筆形（`matchStroke`／`fixedShape`），每筆存 `st.g=[字,第幾筆]`、`st.lv`。不像的維持毛筆筆觸。
- **解鎖改次數制（2027-01-02 使用者定，取代上面的永久解鎖）**：NT$60 一組碼解鎖 3 副；解過的作品重複下載免費（手寫以 `workId`、生成以四段文字辨認）。RPC `cl_use`（`supabase/cl_credits.sql`）。
- 手寫作品改超過 2 個字（只有 1 字的改了就算）視為新的一副：`handKey()` 比對解鎖當時的筆畫指紋（`cl.unlock.fp`）。只在前端判斷。
- **收款改用購買連結（2027-01-03，取代人工寄碼）**：Portaly 付款後寄獨立訂單連結，玩家貼進遊戲 → Edge Function `cl-order`（`supabase/functions/cl-order/`）確認 `status=paid` 且商品編號相符 → 登記進 `cl_codes`。依賴 Portaly 訂單頁的 `__NEXT_DATA__`，對方改版會解不開（只會拒絕，不會誤放）。
