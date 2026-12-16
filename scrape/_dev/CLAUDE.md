# 黏地板除膠（scrape）
網址 https://playgroundtw.com/scrape/

## 檔案
- `scrape/index.html`：整個遊戲。`<script id="core">` 是規則核心（`Game`、`LEVELS`、`scoreOf`），**不能碰 DOM 或 Math.random**；第二個 script 是畫面、聲音、操作。
- 改了 `sw.js` 快取清單才把 `C` 加 1。圖示由 `_dev/tools/make-icons.py` 產生。
- 測試：`node scrape/_dev/test.mjs`（機器人刮完全部關卡＋30 天每日、工具效率、刮傷、評分）。

## 規則
- 地板 100×150 格，每格：`A` 黏著物厚度、`G` 灰／殘渣、`wet` 除膠劑、`soft` 軟化、`H` 刮熱、`F` 剛清乾淨的閃光。
- 口香糖→刮刀；貼紙→除膠劑等 1 秒＋刮刀；膠帶→熱風槍＋刮刀；灰和殘渣→抹布。工具錯幾乎刮不動。
- 同一處快速反覆刮，`H`>1 就刮傷（每道 −5 分）；慢刮不會，抹布不會。
- 乾淨度＝1−(ΣA＋0.25ΣG)／一開始的量；達關卡 `goal` 可按完工，99.5% 自動完工。單一物件剩不到 10% 會整塊脫落。
- 評分：乾淨 60＋無刮痕 25＋時間 15；≥90 三星、≥75 兩星。
- 每日：種子 `hashStr('scrape-'+台灣日期)`，改生成邏輯會讓當天地板變掉。
- 只存本機：`sg.settings`、`sg.best`、`sg.open`（解鎖到第幾關）、`sg.daily`。沒有排行榜。
- 觸控時接觸點在手指上方 44px，避免手指遮住。
- 2026-12-16 優化：接 pg-juice（音效走 PGJuice.tone、靜音＝全站 pg.mute，HUD 加靜音鈕）、刮傷晃動／過關與結算彈跳、PGBoard.pics.scrape 成品圖、回 Playground 加箭頭。
