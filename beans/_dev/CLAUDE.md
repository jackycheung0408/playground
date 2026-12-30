# 小貓偷魚乾（beans）
街機吃豆迷宮的原創版：迷宮、貓、狗、零食、音效全是自己做的，名字不用原作（原作名只放 spec 的 `kw`）。規則數值照公開資料，對照與來源在 `parity.md`。
- `core.js`：先定義 `BEANMAZES`（4 張迷宮由「橫向走道＋直向連通＋切斷點」組出左半再鏡射），再定義規則 `BN`。座標單位＝格，格子中心是整數。方向 0 上 1 左 2 下 3 右。
- `app.js`：畫面與操作（整個畫面短滑換方向、可連續滑；鍵盤方向鍵／WASD）。外殼 `pg-arcade.js`；頁面由 `python3 _dev/tools/new_game.py _dev/tools/specs/beans.json` 產生；圖示 `window.__icon`。
- 改迷宮：只改 `SPEC` 的 v／cut，跑測試（會擋死路、太寬、不連通、不對稱）。
- 分數＝得分，越高越好，排行榜 `beans`。
- 測試：`node beans/_dev/test.mjs`（約 25 秒，含機器人與 300 張隨機迷宮）。
- **隨機**（2026-12-30）：第 1 關抽原本 4 張，之後每關 `BEANGEN.gen` 新產生（不合格退回原圖）；開局抽「本局狀況」`BN.TW`（平常日約 1/4、不連續同一種，上一局存 `beans.tw` 由 app.js 傳 `last`）。改效果後跑 `node beans/_dev/parity-run.mjs`（約 2 分鐘），中位數要在平常日 0.75～1.3 倍，表在 `parity.md`。
