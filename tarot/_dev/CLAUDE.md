# 塔羅抽牌（tarot）
網址 https://playgroundtw.com/tarot/ 。占卜：沒有分數、不接排行榜（不在 `pg-board.js` 的 `GAMES`，也不用加 `LINES`）。

## 檔案
- `core.js`：純邏輯——78 張牌義（正逆位）、洗牌、三張牌整體提示。不碰 DOM。
- `art.js`：牌面與牌背，全部用畫布線條畫（300×500 座標）。
- `app.js`：首頁→洗牌→從 78 張點牌→翻牌解讀、分享圖。
- 測試 `node tarot/_dev/test.mjs`；圖示 `node tarot/_dev/tools/make-icons.mjs`；改了 `sw.js` 快取清單才把 `C` 加 1。

## 規則
- 牌面與解讀全部原創：**不抄現成牌組的圖，也不抄解讀文章**。畫風成熟簡潔（深藍＋金線），不要 Q 版。
- 洗牌用 `crypto`，正逆位各半；牌序在洗牌當下就定了，點哪張就是哪張。
- 問題只存本機（`tarot.last`）。**分享網址固定、分享圖和分享文字都不含問題**（測試會擋）。畫面一定標「僅供娛樂」。
- `pg-share.js` 改版號時，`tarot/index.html`、`tarot/sw.js` 的 `?v=` 也要一起改。
