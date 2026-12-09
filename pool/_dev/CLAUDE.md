# 撞球間（pool）

> 正本在 playground repo 的 `pool/`；網址 https://jackycheung0408.github.io/playground/pool/

## 檔案
- `pool/engine.js`：物理、8 號球規則、電腦對手（`Pool`），**不碰 DOM**；瀏覽器用 `<script src>`，測試用 `require`。
- `pool/index.html`：畫面（Canvas）、操作、選單、線上對戰。音效 WebAudio 合成。`window.PoolApp` 給瀏覽器自動測試用。
- `pool/sw.js`：離線用。自己的檔案網路優先；Supabase 一律不快取。改了快取清單才把 `C` 加 1。
- `pool/manifest.webmanifest`、圖示（`_dev/tools/make-icons.py` 產生）。
- 測試：`node pool/_dev/test.mjs`（push 前 hook 會跑）：語法、PWA、物理（直球進袋、不穿桌）、規則（花色／犯規／8 號）、電腦 5 段互打 50 局都打得完且越難越強。

## 玩法（使用者定案）
- 2D 俯視 8 號球、像素復古風（Cubic11 字型、色塊木框），球是平滑圓。
- 操作：在桌上拖曳＝瞄準（指到哪瞄哪）、「微調」條左右滑細調、「力道」條按住往任意方向拉、放開出桿（拉回原點放開＝取消）。手持母球時直接拖母球。直式螢幕球桌轉 90 度。鍵盤：←→ 微調、↑↓ 力道、空白鍵出桿。
- 規則簡化版：開球後第一顆合法進的球決定花色；犯規（母球進袋、沒碰到球、先碰到的不是自己的球）＝對手手持母球任意擺；8 號不用指定袋；8 號太早進或打 8 號時犯規＝輸；開球進 8 號放回置球點。
- 電腦 5 段：入門／普通／熟手／高手／職業（`AI` 表：瞄準誤差、試打次數、會不會算走位）。
- 輔助瞄準線：預測碰到的球與兩顆球去向，可在選單關。
- 模式：對電腦、線上 2 人、同一台輪流。

## 線上對戰
- Supabase Realtime broadcast，頻道 `pool:<4 碼房號>`（專案 `gerqdagicybtyilihvvm`，publishable key 見 index.html），**不用建表、沒有 SQL**。
- 誰出桿誰模擬：送出 `shot`（出桿參數＋算完的結果狀態）；對方照參數播動畫，播完直接採用送來的狀態（不怕兩邊浮點數差一點）。
- 狀態有版本號 `ver`；`hello` 互報版本，舊的一方採用新的（斷線重連、重新整理都靠這個）。
- 身分：每個分頁 `sessionStorage['pool.online']`，關掉再開用 `localStorage['pool.room']` 撿回（若同身分正開在別的分頁就換新身分）。房主是座位 0，第一個進來的是座位 1，再來的人會看到「房間滿了」。
- 對手斷線：presence 偵測，倒數 60 秒後可「算我贏」或繼續等。自己斷線會顯示重新連線中。
- 再來一局：兩邊都按後由房主開新局，開球輪流。

## 其他
- localStorage：`pool.settings`、`pool.stats`、`pool.room`、共用 `pg.nick`／`pg.dev`。
- 回覆用繁體中文，簡短。
