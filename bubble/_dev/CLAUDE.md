# 彈珠泡泡（bubble）
街機「泡泡龍（Puzzle Bobble 第一代）」玩法的原創版：角色（倉鼠圓圓、海獅嘟嘟）、名字、圖、音效都自己做，關卡自己排。
- `core.js`（`BB`）：規則，單位＝泡泡直徑 1，場地寬 8、奇數排 7 顆，第 `ROWS`=12 排是底線。計分、時間獎勵照原作；天花板間隔 `every()`、自動發射 `IDLE`+`COUNT` 是估的。對照表與來源在 `_dev/parity.md`。
- 關卡每局隨機（2026-12-30）：`genGrid` 用形狀樣板 `SHAPE`（第 1 關只抽 `EASY`）× 左右翻轉 × 顏色重配 × 成團機率（越後面越散），顏色數 `colorsFor`（第 1 關 3 色）；三成機率改用原本 24 張 `LV` 的翻轉換色版。產生後去掉懸空的、確認開局有得消（`playable`），同一局不連續同一張。每 24 關天花板先低一格（最多 3）。
- 本局狀況 `TW`（劇本）：平常日約四分之一，其餘 6 種（漏水、大拍賣、懶惰天花板、新眼鏡、夜市加碼、颱風假），由 `newGame({ last })` 抽、不連續同一種；上次的存 `localStorage['bubble.tw']`（app.js 管）。`mult` 是機器人校正的分數倍率，數字表在 `_dev/parity.md`。
- `app.js`：畫面、操作（拖曳瞄準放開射、← → 空白鍵）、聲音、`window.__icon`。外殼在根目錄 `pg-arcade.js`。
- 頁面由 `_dev/tools/new_game.py _dev/tools/specs/bubble.json --page` 產生，改文字改 spec 再重跑。
- 排行榜 `bubble`，分數越高越好。
- 測試：`node bubble/_dev/test.mjs`（約 25 秒：隨機關卡有效性、劇本公平性、60 種子第 1 關打得完）。
