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
| `boba/` | 手搖大亨 | `boba/_dev/`（先讀 `boba/_dev/CLAUDE.md`） |
| `pool/` | 撞球間 | `pool/_dev/`（先讀 `pool/_dev/CLAUDE.md`） |
| `chunlian/` | 春聯小舖 | `chunlian/_dev/`（先讀 `chunlian/_dev/CLAUDE.md`） |
| `zombie/` | 跳跳殭屍攻菜園 | `zombie/_dev/`（先讀 `zombie/_dev/CLAUDE.md`） |
| `golf/` | 糖果高爾夫 | `golf/_dev/`（先讀 `golf/_dev/CLAUDE.md`） |
| `chordbook/` | 和弦室 | 正本仍在 `~/Documents/chordbook`（有 Suno 同步排程，暫不搬） |

- 改哪款遊戲之前，先讀那款的 `_dev/CLAUDE.md`。
- 網頁檔放 `<遊戲>/`；不該公開或用不到的東西（SQL、測試、工具、文件、node_modules）放 `<遊戲>/_dev/`。
- **新增遊戲**：開新資料夾 `<遊戲>/`（同樣規則），在根目錄 `games.json` 加一筆（名稱、代號、說明、分類、網址、新增日期；每日一題的加 `daily` 欄位就會出現在「今日挑戰」區）。首頁卡片、分類標籤、NEW 標記、機台數、隨機選都自動從它生成；另改 `manifest.webmanifest` 與 `index.html` 的 meta 描述。
- **共用玩家身分**：排行榜遊戲的暱稱存 `localStorage['pg.nick']`、裝置編號存 `pg.dev`（全站共用，舊的 `xx.nick`／`xx.dev` 會自動搬過來）。新遊戲照 goldfish 的 `devId()`／`myNick()` 寫法。
- **Claude 要管整個 Playground**：不只單一遊戲，首頁、`games.json`、跨遊戲共用規則（暱稱、排行榜、SW 快取、測試 hook）都由 Claude 主動維護；改動前先讀對應 `_dev/CLAUDE.md`，改完跑該遊戲測試再推。
- **全站帳號（2026-12-10，階段一）**：根目錄 `pg.js`（各遊戲 `<script src="../pg.js?v=N" defer>`，小豬鎮由 `town.js` 的 `pgLink()` 動態載入）第一次開站自動 Supabase 匿名登入，`PG.jwt()` 拿不到就回公開金鑰（遊戲照常）。排行榜遊戲的 `rpc()` 一律 `Authorization:'Bearer '+(window.PG?await PG.jwt():SBK)`；SQL 的 submit／report 開頭加 `p_device := pg_me(p_device);`、board 用 `device = pg_me(p_device) as me`（有登入就存帳號 id；舊裝置編號被認領過也換成帳號）。**新排行榜照這個寫，並在 `_dev/supabase/pg_account.sql` 的 `pg_move`、`pg_delete_account` 加上新表**。帳號頁 `account.html`（綁 Email、登出、刪帳號）；條款／隱私是全站版，根目錄與 `town/` 各一份內容相同。SQL 與回滾實測：`python3 _dev/tools/pg_sql.py test|apply|rollback`；前端測試 `node _dev/tests/pg.test.mjs`。改 `pg.js` 要把全站所有 `pg.js?v=` 一起加 1（測試會擋）。Email 綁定入口 `pg.js` 的 `EMAIL_ON`（真實寄信驗證前是 false，`?email=1` 可測）。設計與決定見 side-session-notes `account-plan.md`。
- Supabase：life／football／town／pore／bento／goldfish／boba／pool／chunlian／zombie／golf 共用專案 `gerqdagicybtyilihvvm`；SQL 只放在各遊戲的 `_dev/supabase/`，套用要先問使用者。
- 舊 repo（life-sim、football-life、life-simulator）已封存，只剩舊網址轉址；不要再改。

## 測試（push 前 hook 會自動跑：`git config core.hooksPath .githooks`）
- 人生：`node life/_dev/tests/life.js`
- 足球：`node football/_dev/test/run.js 12`
- 小豬鎮：`node town/_dev/tools/town-test.mjs`
- 毛孔小診所：`node pore/_dev/test.mjs`
- 今日便當：`node bento/_dev/test.mjs`
- 夜市撈撈樂：`node goldfish/_dev/test.mjs`
- 手搖大亨：`node boba/_dev/test.mjs`
- 撞球間：`node pool/_dev/test.mjs`
- 春聯小舖：`node chunlian/_dev/test.mjs`
- 跳跳殭屍攻菜園：`node zombie/_dev/test.mjs`
- 糖果高爾夫：`node golf/_dev/test.mjs`
- 全站帳號（pg.js、帳號頁、條款隱私）：`node _dev/tests/pg.test.mjs`
