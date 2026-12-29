# 新接龍（freecell）

照 Windows 95／98／XP 內建新接龍做；對照表 `parity.md`。

- `core.js`：規則（`globalThis.FC`）。`deal(n)` 微軟發牌（同號牌局和原版一樣，測試核對第 1、617 局）；`randomGame` 1～32000 排除 11982；`legal`／`apply`／`move`（排到排可多張，張數上限 `cap`）；`autoOne`／`autoAll` 安全上完成格；`smart` 點一下的目的地；`moves1`、`stuck`；`solve` 最佳優先求解（單張步）；`points` 分數。
- `app.js`：畫面（`PGArcade`）。每張牌有顯示位置 `pos`，每格往目標位置靠（搬牌、自動上、復原都會有動畫）。點一下＝`smart`，拖 8px 以上＝拖曳。底部 `#bar`：復原、重發這局、結束這局。`window.__fc` 測試用。
- 頁面由 `python3 _dev/tools/new_game.py _dev/tools/specs/freecell.json --page` 產生。
- 模式：自由模式（隨機牌局，上排行榜）；選牌局（輸入編號，不計分，送 null）。

## 計分（越高越好）
每張上到完成格 10 分（最多 520）；過關再加 500，再加 max(0, 900 − 秒數)（15 分鐘內越快越多）。最高約 1920。中途按「結束這局」照已上的張數算。

測試：`node freecell/_dev/test.mjs`（發牌核對、搬牌規則、張數上限、自動上、計分、求解 60 局；目前解開 56/60，沒解開的是求解器搜尋上限不夠，不是牌局無解）。
