# 石獅射珠（marble）
2003 年射珠消除（祖瑪）玩法的原創版：石像是原創的石獅子，洞是金色太陽輪，珠上刻原創紋。對照表與來源在 `_dev/parity.md`，改數值先看那份。
- `core.js`（`MB`）：規則，世界 480×480，不碰畫面、亂數可帶種子。軌道 `TRACKS`（6 條，弧長每 1px 一點）、關卡數值 `lv(n)`、`step/fire/swap/aim/insert`。珠鏈 `b[]` 從入口排到洞口，只有接著入口那段會動，缺口兩邊同色就吸回。
- `app.js`：畫面、聲音、操作（拖曳瞄準、放開射、點石獅換珠）。直式上方石板列、橫式放左邊。底圖每關畫一次存起來。外殼在根目錄 `pg-arcade.js`。
- 頁面由 `python3 _dev/tools/new_game.py _dev/tools/specs/marble.json --page` 產生（還沒登記首頁、SQL 時用 `--page`）。圖示 `window.__icon`，封面 `_dev/covers/marble.js`。
- 每局隨機：軌道變形（`variant`/`valid`）、顏色、地板、本局狀況 `TW`（上次的存 `marble.tw`，app 傳 `last`）。數字表在 `parity.md` 最後。
- 分數＝總分（至少 1，乘狀況倍率），排行榜 `marble`，越高越好。
- 測試：`node marble/_dev/test.mjs`（約 14 秒，含各狀況公平測試與機器人：新手中位約第 8 關、熟手 30 關以上）。
