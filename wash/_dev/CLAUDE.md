# 高壓洗騎樓（wash）
網址 https://jackycheung0408.github.io/playground/wash/

- `wash/index.html` 是整個遊戲：`<script id="core">` 是規則（不能碰 DOM、Math.random），第二個 script 是圖案、畫面、聲音、操作。
- 地 90×150 格：`A` 泥、`K` 黑垢、`wet` 濕度（濕的好沖，水往下流，所以由上往下快）。寬噴頭沖不掉 `K`。洗到 96% 自動過關。
- 星：過關 1＋時間內 1＋用水內 1（`parOf`）。貓一直走、不定時衝刺（`catStep`），噴到 +3 秒並衝走。第一次噴才開始計時。
- 圖案 `PAT` 16 款：畫在 60×100 小畫布再轉馬賽克磚。0–11 是關卡，12–15 每日限定。順序就是圖鑑編號，只能往後加。
- 每日：`dailyLevel`／`dailySeed`（台灣日期）；改生成邏輯會換掉當天的地。
- 本機：`ws.best`、`ws.open`、`ws.daily`、`ws.got`、`ws.mute`。沒有排行榜。
- 測試 `node wash/_dev/test.mjs`（加參數 `all` 列出每日標準）；圖示 `python3 wash/_dev/tools/make-icons.py`。改快取清單才把 sw.js 版本加 1。
