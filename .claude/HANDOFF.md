# 交接：給另一台電腦的 Claude（2026-12-09）

> 讀完這份再動手。專案規則在 `.claude/CLAUDE.md`（新增遊戲怎麼加、測試、Supabase），這份只補「現在做到哪、接下來做什麼、哪些不要碰」。

## 你的任務：做 7 款新遊戲
使用者 2026-12-09 選好的，都還沒開工。每款開一個獨立 session（各自 worktree／分支），流程：
1. 先用 AskUserQuestion 按鈕把玩法、規格問清楚，列計畫給使用者批准才動手。
2. 照 `.claude/CLAUDE.md`「新增遊戲」：`<遊戲>/` 網頁檔＋`<遊戲>/_dev/`（CLAUDE.md、測試）、`games.json` 加條目（分類用現有的：模擬／小遊戲／運動／音樂…）、PWA（manifest、圖示、sw.js）、測試加進 `.githooks/pre-push`。
3. 手機尺寸本機實測可完整玩一局、測試通過、截圖給使用者看並同意後才推 main（推前 `git pull --rebase`，大家都改 `games.json`）。
4. 一次全開 7 個很耗額度，先問使用者要全開還是分批。

| # | 遊戲 | 玩法重點 |
|---|---|---|
| 1 | 夜市射氣球 | 一面牆的氣球左右飄，點擊用 BB 槍射破；有風、限時；依命中換娃娃收進圖鑑；每日挑戰比命中率排行。可沿用 `goldfish/`（夜市撈撈樂）的夜市風格 |
| 2 | 剝蝦達人 | 手指剝蝦殼、抽腸泥，殼剝得越完整分數越高；手感震動、剝殼聲 |
| 3 | 黏地板除膠 | 刮掉地板上的口香糖、貼紙殘膠，越刮越乾淨；每天一塊新地板 |
| 4 | 珍奶搖搖杯 | 搖晃手機讓珍珠和冰塊均勻、不能溢出；可和 `boba/`（手搖大亨）連動 |
| 5 | 拆快遞箱 | 割膠帶、拆氣泡紙、捏破泡泡，開出隨機小物收進圖鑑 |
| 7 | 捷運擠車廂 | 俯視，把乘客塞進車廂，關門前塞最多、不能夾到人；每天一班車 |
| 9 | 騎車鑽車陣 | 機車在台式車陣左右鑽，閃公車、躲坑洞、黃燈衝或停；無盡跑酷 |

（編號照使用者原本的清單，6、8、10 沒選。）題材全部原創，不可重製現有遊戲的名字、角色、畫風。

## 不要碰（另一台電腦的 session 正在做，還沒推）
- **全站會員系統**（Supabase Auth、玩家卡、共用貨幣、小豬鎮舊帳號綁定）：會改登入、各遊戲排行榜 SQL、條款隱私頁。新遊戲先照現行 `pg.nick`／`pg.dev` 規則做排行榜，之後由會員系統統一改成 user_id。
- **撞球間 `pool/`**：加 9 號球、英式、14-1，修拉桿提示、球轉動、碰撞力道。
- **春聯小舖 `chunlian/`**：手機筆觸粗細、下載春聯格式、寫完清空或存檔。
- **跳跳殭屍攻菜園 `zombie/`**：新手教學、怎麼玩說明。
- **糖果高爾夫 `golf/`**：球桿與角色、揮桿動作、風向坡度、加難度。
- 小豬鎮 `town/`、和弦室 `chordbook/`。

## 環境設定（新電腦第一次）
1. `git clone https://github.com/jackycheung0408/playground.git ~/Documents/sim-games/playground`
2. `git config core.hooksPath .githooks`（push 前自動跑有改到的遊戲的測試）
3. GitHub 推送權限：用有權限的帳號登入 `gh auth login`，或請使用者把你的帳號加成 repo 協作者。
4. 排行榜要套 SQL 時：需要 Supabase 個人 token。請使用者在 https://supabase.com/dashboard/account/tokens 產生，寫進 `~/.zshrc` 的 `SUPABASE_ACCESS_TOKEN`（不要寫進 repo）。套用方式：在 `town/_dev/tools/sql/` 執行
   `zsh -ic 'python3 -c "import os,sql;b=sql.ApiBackend(os.environ[\"SUPABASE_ACCESS_TOKEN\"]);print(b.run(open(\"<sql 絕對路徑>\").read()))"'`
   套用前一定要問使用者；套完用 publishable key 打 RPC 實測（送分、假分數被擋、資料表不能直接讀），測試資料要刪。排行榜寫法參考 `pore/_dev/supabase/pore_daily.sql`、`goldfish/`。

## 使用者習慣
- 繁體中文、簡短；先列下一步動作；有 ADHD，一次一件事、清單 ≤5 項。
- 先問再做；測完先給他看再推；推 main（＝部署上線）一定要他同意。
- 他用手機玩，操作要手機直覺；主畫面 web app 會留舊畫面，上線後提醒他從多工畫面滑掉重開。
