# 綁粽子（zongzi）
網址 https://playgroundtw.com/zongzi/

## 檔案
- `zongzi/index.html`：整個遊戲。`<script id="core">` 是計分規則（純函式，不碰 DOM、不用 Math.random）；第二個 script 是畫面（canvas）、聲音、操作、排行榜。
- 改了 `sw.js` 快取清單才把 `C` 加 1。圖示由 `_dev/tools/make-icons.py` 產生。
- 測試：`node zongzi/_dev/test.mjs`（全剛好＝100、過頭＝0、南北料、3 圈最好、一串上限 1000 對得上 SQL）。
- 手動測試 hook：`window.__zz`（S、G、finish、startRope）。

## 玩法（使用者 2026-12-13 定：手感療癒、不是每日一題、要線上排行榜）
- 選南部粽（花生、栗子、蛋黃、香菇、滷肉）或北部粽（蛋黃、香菇、滷肉、蝦米、油蔥酥）；料盤 8 樣含綠豆當干擾。
- 每顆 7 步：捲葉（按住放手）→ 倒米 → 點 5 樣餡 → 再鋪米 → 蓋葉（擺動時點）→ 畫圈繞繩（3 圈最好）→ 按住拉緊（越拉越快，超過會斷）。
- 加權總分 0～100；≥92 完美、≥78 漂亮、≥55 還行掛上去、<55 散掉不算分。一串 10 顆，總分 0～1000。
- localStorage：`zz.best`、`zz.sent`、`zz.style`、`zz.how`。

## 排行榜
- 不寫遊戲專屬 SQL，改用全站共用 `pg_scores`／`pg-board.js`（另一個 session 在做，2026-12-13 還沒上 main）。
- 已留好位置：`index.html` 的 `PG.submit('zongzi', 一串總分)`、`PG.show('zongzi')`；pg-board.js 上線後在 `<head>` 引入、照它的 API 對一下即可。分數 0～1000，越高越好。
- 未接上前排行榜按鈕顯示「即將開放」＋本機最佳。

## 手感（2026-12-16）
- 音效／震動／靜音走 `pg-juice.js`（舊 `zz.mute` 會轉進 `pg.mute`）；HUD 有共用靜音鈕；結算成品圖 `PGBoard.pics.zongzi`。320×568 驗過無橫向捲軸、按鈕≥44px。
