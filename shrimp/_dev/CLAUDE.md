# 剝蝦達人（shrimp）

網址 https://playgroundtw.com/shrimp/ ；測試 `node shrimp/_dev/test.mjs`

- `index.html`：整個遊戲。`<script id="core">` 是規則（不能碰 DOM，測試直接跑）；第二個 script 是畫面、音效、操作。
- `sw.js`：改快取清單才把 `C` 加 1。圖示：`python3 shrimp/_dev/tools/make-icons.py`。

## 玩法
- 第一次碰到螢幕才開始倒數 60 秒。每隻：拔頭 → 5 節殼（橫向撥，順序不限，可一筆連撥）→ 重新按住、往上抽腸泥。
- 脫落瞬間的手速 `v`：≤ 上限＝完整 1、≤ 1.9 倍＝碎殼 0.25、更快＝扯肉 0（另扣 15）。
- 腸泥超速會累積拉力，到 1 就斷；分數照抽出的比例。
- 分數＝底分 ×(0.2 + 0.5×殼完整 + 0.3×腸泥，斷掉的腸泥再減半) − 15×扯肉；完美連續每隻 +10%，最多 +50%。手感數值都在 `SP` 與 `KINDS`。
- 每日：種子 `shrimp-`＋台灣日期，第 i 隻只由種子決定。只存本機：`sp.daily`、`sp.best`、`sp.settings`。沒有排行榜、不碰 Supabase。
- 2026-12-16 優化：接 pg-juice（音效／震動／靜音共用 pg.mute）、完美與扯肉的 HUD 彈跳晃動、結算分數彈跳飄字、PGBoard.pics.shrimp 成品圖、拿掉自製分享鈕（用共用的）。
