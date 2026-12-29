# 彈珠泡泡（bubble）
街機「泡泡龍（Puzzle Bobble 第一代）」玩法的原創版：角色（倉鼠圓圓、海獅嘟嘟）、名字、圖、音效都自己做，關卡自己排。
- `core.js`（`BB`）：規則，單位＝泡泡直徑 1，場地寬 8、奇數排 7 顆，第 `ROWS`=12 排是底線。計分、時間獎勵照原作；天花板間隔 `every()`、自動發射 `IDLE`+`COUNT` 是估的。對照表與來源在 `_dev/parity.md`。
- 關卡 `LV`：24 關，一列一字串（偶數排 8 格、奇數 7 格，`.` 空、0～7 顏色）。打完 24 關循環，顏色換、天花板一開始就低一格（最多 3）。
- `app.js`：畫面、操作（拖曳瞄準放開射、← → 空白鍵）、聲音、`window.__icon`。外殼在根目錄 `pg-arcade.js`。
- 頁面由 `_dev/tools/new_game.py _dev/tools/specs/bubble.json --page` 產生，改文字改 spec 再重跑。
- 排行榜 `bubble`，分數越高越好。
- 測試：`node bubble/_dev/test.mjs`（含機器人：新手中位約第 15 關、熟手約第 18 關）。
