# 踩地雷（mines）

照 Windows 95／98／XP 內建踩地雷做；對照表 `parity.md`。

- `core.js`：規則（`globalThis.MW`），不碰畫面。`make(w,h,n,seed,zero)` 第一下才埋雷；`open`／`mark`／`chord`／`tick`／`shown`；`stage(k)` 自由模式第 k 盤大小；`boardScore`；`botStep` 機器人。
- `app.js`：畫面與操作（`PGArcade`）。滑鼠左鍵放開翻、右鍵按下插旗、左右鍵一起或中鍵翻周圍（瀏覽器第二顆鍵只送 pointermove，所以在 capture 的 pointermove 判斷）。觸控：點翻、長按 0.42 秒插旗（震動）、拖 10px 以上變捲動不翻、兩指縮放；下方 `#fm` 鈕切成點一下插旗（電腦隱藏）。`window.__mines.V` 是測試用的版面資訊。
- 頁面由 `python3 _dev/tools/new_game.py _dev/tools/specs/mines.json --page` 產生，不要手改 `index.html`。
- 模式：初級／中級／高級記最快秒數（`mines.best.b|i|e`），送 `PGBoard.submit('mines', null, el)`；自由模式送分數上榜。

## 自由模式算分
第 k 盤（從 0 起）：寬 min(30, 8+2k)、高 min(16, 8+k)、雷密度 min(17%, 10%+0.7%k)，第一下周圍保證沒雷。
每過一盤得「雷數 × 10 × 速度倍率」，倍率＝(安全格數 × 0.4 秒) ÷ 用時，限制在 1～3 倍。踩到雷就結束，當盤不給分。所以要快（倍率）也要穩（盤越後面雷越多、分越高）。
機器人（每步 0.8 秒、會猜）中位走 7 盤約 2100 分，最好約 8400 分。

測試：`node mines/_dev/test.mjs`（第一下安全、展開、插旗、翻周圍、勝負、計時、機器人勝率：初級約 77%、中級 56%、高級 13%）。
