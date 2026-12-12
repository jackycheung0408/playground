# 交接：給另一台電腦的 Claude（2026-12-12 更新）

> 先讀 `.claude/CLAUDE.md`（結構、新增遊戲、測試、Supabase 規則）。這份只補「現在做到哪、接下來做什麼、哪些不要碰」。

## 現況
Playground 已有 30 款，首頁讀 `games.json` 自動產生卡片、分類、今日挑戰、NEW 標記。

## 你的任務：第 3 批 4 款新遊戲（還沒開工）
| 遊戲 | 備註 |
|---|---|
| 早餐店老闆娘 | 經營／點餐快手類 |
| 夾娃娃機台主 | 可沿用夜市系列風格 |
| 臥底是誰 | 一支手機輪流傳的派對遊戲，不用連線 |
| 線上你畫我猜 | 需要 Supabase Realtime／SQL，**開工前先問使用者** |

流程：
1. 每款先用 AskUserQuestion 按鈕把玩法問清楚，再動手。題材原創，不可重製現有遊戲。
2. 照 `.claude/CLAUDE.md`「新增遊戲」做：`<遊戲>/`＋`<遊戲>/_dev/`（CLAUDE.md、測試）、`games.json`、PWA、測試加進 `.githooks/pre-push`。
3. 手機尺寸實測可完整玩一局、測試通過後，**直接加首頁卡片推上 main，不用再問**（使用者 2026-12-10 定的規則）。推前 `git pull --rebase`。
4. 套 Supabase SQL、改既有遊戲：仍要先問使用者。
5. 同時開的 session 最多 5 個。

## 不要碰
- **全站會員系統**（匿名登入、玩家卡、糖果貨幣、小豬鎮舊帳號綁定）：在另一台電腦的分支 `claude/pg-account-*` 進行中，還沒上 main。新遊戲排行榜先照現行 `pg.nick`／`pg.dev` 規則。
- 小豬鎮 `town/`、和弦室 `chordbook/`。

## 環境設定（新電腦第一次）
1. `git clone https://github.com/jackycheung0408/playground.git ~/Documents/sim-games/playground`
2. `git config core.hooksPath .githooks`
3. GitHub 推送權限：`gh auth login` 用有權限的帳號，或請使用者把你的帳號加成協作者。
4. 套 SQL 需要 Supabase 個人 token：請使用者在 https://supabase.com/dashboard/account/tokens 產生，放進 `~/.zshrc` 的 `SUPABASE_ACCESS_TOKEN`（不要寫進 repo）。套用：在 `town/_dev/tools/sql/` 執行
   `zsh -ic 'python3 -c "import os,sql;b=sql.ApiBackend(os.environ[\"SUPABASE_ACCESS_TOKEN\"]);print(b.run(open(\"<sql 絕對路徑>\").read()))"'`
   套完用 publishable key 打 RPC 實測（送分、假分數被擋、資料表不能直接讀），測試資料要刪。寫法參考 `pore/_dev/supabase/pore_daily.sql`。

## 回覆風格
- 繁體中文、簡短；第一行就是下一步動作；一次一件事、清單 ≤5 項。
- 使用者用手機玩，操作要手機直覺；上線後提醒他主畫面 app 從多工畫面滑掉重開才會更新。
