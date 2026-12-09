# Playground（所有遊戲的唯一正本）

網址 https://jackycheung0408.github.io/playground/ ，推到 main 就由 GitHub Pages 部署（Jekyll，底線開頭的資料夾不會被發布）。

## 結構：一款遊戲一個資料夾
| 資料夾 | 遊戲 | 開發資料（SQL／測試／工具／說明） |
|---|---|---|
| `life/` | 人生模擬器 | `life/_dev/`（先讀 `life/_dev/CLAUDE.md`） |
| `football/` | 足球員模擬器 | `football/_dev/`（先讀 `football/_dev/CLAUDE.md`） |
| `town/` | 小豬鎮 | `town/_dev/`（先讀 `town/_dev/CLAUDE.md`；發版用 `/ship-town`） |
| `pore/` | 毛孔小診所 | `pore/_dev/`（先讀 `pore/_dev/CLAUDE.md`） |
| `bento/` | 今日便當 | `bento/_dev/`（先讀 `bento/_dev/CLAUDE.md`） |
| `goldfish/` | 夜市撈撈樂 | `goldfish/_dev/`（先讀 `goldfish/_dev/CLAUDE.md`） |
| `chordbook/` | 和弦室 | 正本仍在 `~/Documents/chordbook`（有 Suno 同步排程，暫不搬） |

- 改哪款遊戲之前，先讀那款的 `_dev/CLAUDE.md`。
- 網頁檔放 `<遊戲>/`；不該公開或用不到的東西（SQL、測試、工具、文件、node_modules）放 `<遊戲>/_dev/`。
- **新增遊戲**：開新資料夾 `<遊戲>/`（同樣規則），首頁 `index.html` 加一張機台卡片（更新機台數、隨機選、數字鍵），`manifest.webmanifest` 的描述一起改。
- Supabase：life／football／town／pore 共用專案 `gerqdagicybtyilihvvm`；SQL 只放在各遊戲的 `_dev/supabase/`，套用要先問使用者。
- 舊 repo（life-sim、football-life、life-simulator）已封存，只剩舊網址轉址；不要再改。

## 測試（push 前 hook 會自動跑：`git config core.hooksPath .githooks`）
- 人生：`node life/_dev/tests/life.js`
- 足球：`node football/_dev/test/run.js 12`
- 小豬鎮：`node town/_dev/tools/town-test.mjs`
- 毛孔小診所：`node pore/_dev/test.mjs`
- 今日便當：`node bento/_dev/test.mjs`
- 夜市撈撈樂：`node goldfish/_dev/test.mjs`
