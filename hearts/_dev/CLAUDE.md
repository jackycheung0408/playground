# 傷心小棧（hearts）
Windows 95／98／XP 內建「傷心小棧（Hearts）」的原創版：牌面、牌背、電腦名字（小美、老王、阿芬）都自己做。
- `core.js`（`HT`）：規則，牌 0～51（花色＝c/13：梅花、方塊、黑桃、紅心；點數＝c%13，0 是 2、12 是 A）。座位 0 自己、1 左、2 上、3 右，順時針出牌。流程：`pass` → `play`（四張後 `done`＝誰吃）→ `collect` → 13 墩後 `hand`（計分表）→ `next`；有人到 100 分 `over`。
- 電腦 `aiPass`／`aiPlay` 只看自己的手牌、桌上的牌；七成隨手出（使用者偏好簡單），所以新手也贏得了。
- 排行榜分數 `rankScore`（越高越好、至少 1）：(100 − 自己的分，最低 0) ＋ 名次獎勵（100／40／15／0）＋ 每次全收 26。
- `app.js`：畫面、觸控（點牌選／出）、鍵盤（← → 空白鍵 Enter）、`window.__icon`。`window.__ht` 是截圖測試用。
- 頁面由 `_dev/tools/new_game.py _dev/tools/specs/hearts.json --page` 產生。對照表 `_dev/parity.md`。
- 測試：`node hearts/_dev/test.mjs`（規則逐條＋電腦互打 600 局；新手打法拿第一約 13%、電腦打法約 25%）。
