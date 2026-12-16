# 夜市射氣球（balloon）

網址 https://playgroundtw.com/balloon/ 。測試：`node balloon/_dev/test.mjs`

- `index.html`：整個遊戲。`<script id="core">` 是規則（`Game`、`DOLLS`），**不能碰 DOM**，測試直接跑；第二段是畫面、音效、流程。
- `sw.js`：自己的檔案網路優先。圖示由 `_dev/tools/make-icons.py` 產生。
- `_dev/games-entry.json`：給首頁 `games.json` 的條目。

## 規則
- 60 秒、5×4 氣球，每排左右飄，最後 20 秒更快；射破 2.6 秒後補新的。
- 點一下開槍，飛 0.4 秒；落點 = 點的位置 + 風級 × 11（牆面座標 360×500）。風 1～5 級，每 7.5 秒換、換前 1.5 秒閃黃。開火當下的風決定偏移。
- 普通氣球 1 票、小金氣球 3 票；8／20／35／55 票換四級娃娃（16 款，沒收過的優先 75%）。
- 每日：種子 `balloon-`＋台灣日期；牆、風、補的氣球都只看種子，不受打法影響。比命中率（金氣球也只算 1 中），同率比命中數，**至少 30 發**才算；可重玩、留最佳。
- 只存本機、沒有排行榜：`bl.settings`、`bl.daily`、`bl.best`、`bl.dolls`（娃娃 id 不要改）。

## 排行榜（2026-12-14 雙榜）
自由玩票數→主榜 balloon（extra.acc 命中率）；今日挑戰命中率×100→balloon_d。主入口是自由模式，今日題是第二顆按鈕。
- 2026-12-16 優化：靜音接 `PGJuice`、震動走 `PGJuice.buzz`、命中票／命中率彈跳、成品圖 `PGBoard.pics.balloon`（pg-board 載入後才設）、自製分享鈕拿掉改用共用鈕、暫停鈕 44px。
