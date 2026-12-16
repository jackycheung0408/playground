# 燒金紙（joss）

> 網址 https://playgroundtw.com/joss/ ；測試：`node joss/_dev/test.mjs`

- 情境：初一十五拜拜完顧金爐。民間信仰題材，文字保持尊重、溫馨，不嘲弄。
- `joss/index.html`：整個遊戲。`<script id="core">` 是規則核心（`BZ`、`PAPERS`、`Burn`），**不能碰 DOM**，測試直接拿來跑。第二段是畫面、粒子（火、火星、紙灰）、音效、選單。
- 操作：往下滑＝折一下（刈金、福金 2 次，壽金 3 次）；往上滑或折好後點一下＝放進金爐。
- 火勢 F 往「燒著張數×`PER`」靠；`LO`～`HI` 放入才得分＋連擊；火太旺（>`OVER` 或同時 `MAXN` 張）或沒折好就丟＝紙灰飛出扣 5 分；F < `OUT` 火熄、提早結束。一局 60 秒。
- 星等：1200／700／300 分（約每 1／1.2／1.4 秒放一張）。手感調 `BZ`。
- 只存本機最佳分 `joss.best`，沒有排行榜、不碰 Supabase。改快取清單才把 sw.js 的 `C` 加 1。圖示用 `_dev/tools/make-icons.py`。
- 手感（2026-12-16）：音效／震動走 `pg-juice.js`（原本沒有靜音，現在選單與暫停卡有 `muteButton`、同步 `pg.mute`）；放金紙／連擊有彈跳飄字、紙灰晃動；結算成品圖 `PGBoard.pics.joss`。
