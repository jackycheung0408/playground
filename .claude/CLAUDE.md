# Playground（所有遊戲的唯一正本）

網址 https://playgroundtw.com/ ，推到 main 就由 Cloudflare Pages 部署（建置 `sh _dev/tools/cf-build.sh` → `_site`，底線／點開頭的資料夾不會被發布；網站一律用根路徑 `/`）。
舊網址 jackycheung0408.github.io/playground/ 的 GitHub Pages 只發布搬家頁（`_dev/move/shim.html`，workflow `old-site-move`）：把舊網址的 localStorage／IndexedDB 備份帶到新站 `move.html`（只補新站沒有的 key，`pg.movedIn` 防重複搬），再轉到對應新路徑。不要在這個 repo 加 CNAME（會讓 GitHub 301，搬家頁跑不到）。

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
| `shrimp/` | 剝蝦達人 | `shrimp/_dev/`（先讀 `shrimp/_dev/CLAUDE.md`） |
| `metro/` | 捷運擠車廂 | `metro/_dev/`（先讀 `metro/_dev/CLAUDE.md`） |
| `balloon/` | 夜市射氣球 | `balloon/_dev/`（先讀 `balloon/_dev/CLAUDE.md`） |
| `unbox/` | 拆快遞箱 | `unbox/_dev/`（先讀 `unbox/_dev/CLAUDE.md`） |
| `lineup/` | 五大聯賽排陣容 | `lineup/_dev/`（先讀 `lineup/_dev/CLAUDE.md`） |
| `scrape/` | 黏地板除膠 | `scrape/_dev/`（先讀 `scrape/_dev/CLAUDE.md`） |
| `scooter/` | 騎車鑽車陣 | `scooter/_dev/`（先讀 `scooter/_dev/CLAUDE.md`） |
| `shake/` | 珍奶搖搖杯 | `shake/_dev/`（先讀 `shake/_dev/CLAUDE.md`） |
| `apple/` | 一刀削蘋果 | `apple/_dev/`（先讀 `apple/_dev/CLAUDE.md`） |
| `trash/` | 追垃圾車 | `trash/_dev/`（先讀 `trash/_dev/CLAUDE.md`） |
| `wash/` | 高壓洗騎樓 | `wash/_dev/`（先讀 `wash/_dev/CLAUDE.md`） |
| `film/` | 貼膜師傅 | `film/_dev/`（先讀 `film/_dev/CLAUDE.md`） |
| `ring/` | 夜市套圈圈 | `ring/_dev/`（先讀 `ring/_dev/CLAUDE.md`） |
| `pancake/` | 蔥抓餅快手 | `pancake/_dev/`（先讀 `pancake/_dev/CLAUDE.md`） |
| `ear/` | 掏耳朵小舖 | `ear/_dev/`（先讀 `ear/_dev/CLAUDE.md`） |
| `mosquito/` | 半夜打蚊子 | `mosquito/_dev/`（先讀 `mosquito/_dev/CLAUDE.md`） |
| `price/` | 猜多少錢 | `price/_dev/`（先讀 `price/_dev/CLAUDE.md`；題庫要有來源） |
| `wire/` | 解耳機線 | `wire/_dev/`（先讀 `wire/_dev/CLAUDE.md`） |
| `undercover/` | 臥底是誰 | `undercover/_dev/`（先讀 `undercover/_dev/CLAUDE.md`） |
| `draw/` | 你畫我猜（線上） | `draw/_dev/`（先讀 `draw/_dev/CLAUDE.md`；Realtime 不用 SQL） |
| `claw/` | 夾娃娃機台主 | `claw/_dev/`（先讀 `claw/_dev/CLAUDE.md`） |
| `joss/` | 燒金紙 | `joss/_dev/`（先讀 `joss/_dev/CLAUDE.md`） |
| `dishes/` | 洗碗槽大作戰 | `dishes/_dev/`（先讀 `dishes/_dev/CLAUDE.md`） |
| `scratch/` | 刮刮樂老闆 | `scratch/_dev/`（先讀 `scratch/_dev/CLAUDE.md`） |
| `onestroke/` | 一筆畫台灣 | `onestroke/_dev/`（先讀 `onestroke/_dev/CLAUDE.md`；排行榜 SQL 待套用） |
| `eggcake/` | 跳房子雞蛋糕 | `eggcake/_dev/`（先讀 `eggcake/_dev/CLAUDE.md`；排行榜 SQL 待套用） |
| `zongzi/` | 綁粽子 | `zongzi/_dev/`（先讀 `zongzi/_dev/CLAUDE.md`） |
| `breakfast/` | 早餐店老闆娘 | `breakfast/_dev/`（先讀 `breakfast/_dev/CLAUDE.md`；排行榜 bf_daily 已套用，pg-board 上線後改接） |
| `crossing/` | 紅綠燈過馬路 | `crossing/_dev/`（先讀 `crossing/_dev/CLAUDE.md`；排行榜待接 pg-board.js） |
| `yuelao/` | 拜月老求籤 | `yuelao/_dev/`（先讀 `yuelao/_dev/CLAUDE.md`） |
| `redpacket/` | 搶紅包 | `redpacket/_dev/`（先讀 `redpacket/_dev/CLAUDE.md`） |
| `stirfry/` | 熱炒店喊菜 | `stirfry/_dev/`（先讀 `stirfry/_dev/CLAUDE.md`；pg_games 待套用） |
| `pachi/` | 夜市彈珠台 | `pachi/_dev/`（先讀 `pachi/_dev/CLAUDE.md`） |
| `parking/` | 騎樓停機車 | `parking/_dev/`（先讀 `parking/_dev/CLAUDE.md`；排行榜 pg_games SQL 待套用） |
| `restock/` | 便利商店補貨 | `restock/_dev/`（先讀 `restock/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `notes/` | 補習班抄筆記 | `notes/_dev/`（先讀 `notes/_dev/CLAUDE.md`；pg_games 待套用） |
| `shaveice/` | 剉冰堆山 | `shaveice/_dev/`（先讀 `shaveice/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `ktv/` | KTV 點歌王 | `ktv/_dev/`（先讀 `ktv/_dev/CLAUDE.md`；pg_games 待套用） |
| `nextline/` | 百萬大歌星 | `nextline/_dev/`（先讀 `nextline/_dev/CLAUDE.md`） |
| `fryer/` | 鹽酥雞炸鍋 | `fryer/_dev/`（先讀 `fryer/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `pigeon/` | 鴿子餵食廣場 | `pigeon/_dev/`（先讀 `pigeon/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `tiltmaze/` | 重力迷宮 | `tiltmaze/_dev/`（先讀 `tiltmaze/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `parade/` | 陣頭護遶境 | `parade/_dev/`（先讀 `parade/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `drumfight/` | 鑼鼓打妖 | `drumfight/_dev/`（先讀 `drumfight/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `betel/` | 檳榔攤包葉 | `betel/_dev/`（先讀 `betel/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `dice/` | 廟口十八仔 | `dice/_dev/`（先讀 `dice/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `snakeevo/` | 蛇的進化 | `snakeevo/_dev/`（先讀 `snakeevo/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `go9/` | 迷你圍棋 | `go9/_dev/`（先讀 `go9/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `sudoku/` | 數獨變體 | `sudoku/_dev/`（先讀 `sudoku/_dev/CLAUDE.md`） |
| `demolish/` | 物理拆樓 | `demolish/_dev/`（先讀 `demolish/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `drawline/` | 畫線物理 | `drawline/_dev/`（先讀 `drawline/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `iceslide/` | 滑冰撞牆 | `iceslide/_dev/`（先讀 `iceslide/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `gemrpg/` | 寶石地城 | `gemrpg/_dev/`（先讀 `gemrpg/_dev/CLAUDE.md`；pg_games 待套用） |
| `circuit/` | 電路連線 | `circuit/_dev/`（先讀 `circuit/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `battleship/` | 戰艦對決 | `battleship/_dev/`（先讀 `battleship/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `parkour/` | 屋頂跑酷 | `parkour/_dev/`（先讀 `parkour/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `tiaoqi/` | 跳棋 | `tiaoqi/_dev/`（先讀 `tiaoqi/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `xiangqi/` | 象棋 | `xiangqi/_dev/`（先讀 `xiangqi/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `gomoku/` | 五子棋 | `gomoku/_dev/`（先讀 `gomoku/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `wordchain/` | 詞語接龍對戰 | `wordchain/_dev/`（先讀 `wordchain/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `wordblock/` | 拼字方塊 | `wordblock/_dev/`（先讀 `wordblock/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `origami/` | 折紙解謎 | `origami/_dev/`（先讀 `origami/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `dungeonlord/` | 魔王城經營 | `dungeonlord/_dev/`（先讀 `dungeonlord/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `reversi/` | 黑白棋 | `reversi/_dev/`（先讀 `reversi/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `bomber/` | 爆米花大亂鬥 | `bomber/_dev/`（先讀 `bomber/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `siege/` | 夜市攻城戰 | `siege/_dev/`（先讀 `siege/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `cardtower/` | 小吃爬塔 | `cardtower/_dev/`（先讀 `cardtower/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `towermaze/` | 塔防迷宮 | `towermaze/_dev/`（先讀 `towermaze/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `autochess/` | 廟會自走棋 | `autochess/_dev/`（先讀 `autochess/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `lots/` | 抽籤機（工具，無排行榜） | `lots/_dev/`（先讀 `lots/_dev/CLAUDE.md`） |
| `astro/` | 星座命盤占卜（占卜，無排行榜） | `astro/_dev/`（先讀 `astro/_dev/CLAUDE.md`） |
| `type16/` | 16 型人格（趣味測驗） | `type16/_dev/`（先讀 `type16/_dev/CLAUDE.md`；無排行榜） |
| `chordbook/` | 和弦室 | 正本仍在 `~/Documents/chordbook`（有 Suno 同步排程，暫不搬） |

- 改哪款遊戲之前，先讀那款的 `_dev/CLAUDE.md`。
- 網頁檔放 `<遊戲>/`；不該公開或用不到的東西（SQL、測試、工具、文件、node_modules）放 `<遊戲>/_dev/`。
- **新增遊戲**：開新資料夾 `<遊戲>/`（同樣規則），在根目錄 `games.json` 加一筆（名稱、代號、說明、分類、網址、新增日期；`line` 寫 12 字內的一句玩法；每日一題的加 `daily` 欄位，封面就會標「今日」；`cat` 是 1–2 個分類的陣列，只能用 `index.html` 的 `PGFind.CATS` 那 16 個；`kw` 選填，放搜尋別名，用空格分開）。首頁卡片、分類標籤、NEW 標記、機台數、隨機選都自動從它生成；封面用遊戲畫面 `covers/<id>.webp`（360×360，截實際遊玩中的畫面），在 `games.json` 填 `image`；沒填就退回代表色＋`code` 英文大字（使用者 2026-12-13 定：改用遊戲畫面）；另改 `manifest.webmanifest` 與 `index.html` 的 meta 描述。
- **搜尋與分享預覽自動產生**（2026-12-15）：`_dev/tools/seo.mjs` 在 Cloudflare 建置時由 `games.json` 產生 `robots.txt`、`sitemap.xml`、首頁 JSON-LD，並把遊戲頁缺的 canonical／og／twitter 標籤補進 `_site`（原始檔不動，自己寫好的保留）。新遊戲只要 `games.json` 的 `line`／`desc`／`image` 填齊；pre-push 會跑 `node _dev/tests/seo.test.mjs` 擋漏。宣傳草稿在 `_dev/docs/promo.md`。
- **結算分享**（2026-12-15 使用者定）：`PGBoard.submit／submitDaily` 自動放一顆「分享」（沒用 submit 的呼叫 `PGBoard.shareRow('<id>', 分數, 元素)`），送出 1080×1350 圖（有 QR、有取暱稱就放）＋玩笑句＋`?vs=分數` 網址（今日題加 `&d=月日`；暱稱不進網址）。朋友點開先看到「朋友 872 分，換你挑戰」，打完顯示輸贏、鈕變「回敬朋友」；過期今日題不比分；網址的分數可被改，只顯示、不進榜。破個人紀錄（`pg.best`）時分享鈕變醒目。圖、小窗、每款玩笑句在 `pg-share.js`（新遊戲要在 `LINES` 加一句、不寫真實品牌，測試會擋漏；改檔要把 `PSV`、首頁與 `sw.js` 的 `?v=` 一起加 1）。遊戲自己的成品圖設 `PGBoard.pics.<id> = () => canvas`，會自動裝框加 QR。畫面已有文字為「分享」或「分享成績」的按鈕就不重複放（約 24 款舊的待換成共用鈕）。越少越好的新榜要把代號加進 `pg-board.js` 的 `LOW`（測試會和 SQL 比對）。
- **新遊戲做完就上架**（使用者 2026-12-10 定）：新遊戲做好、測試通過後，直接加首頁卡片並推上 main，不用再問。只適用新遊戲上架；套 Supabase SQL、改既有遊戲仍照原規則先問。
- **全球排行榜一律用 pg-board**（2026-12-13 定）：全站共用一張 `pg_scores`（每款×每天×每裝置留最佳）＋設定表 `pg_games`（分數上下限、越低越好）。新遊戲：`<script src="../pg-board.js" defer></script>`，結算時 `PGBoard.submit('<id>', 分數或 null, 結算畫面某元素)`（null＝這局不上榜），在 `pg-board.js` 的 `GAMES` 加一筆、在 `_dev/supabase/pg_scores.sql` 的 `pg_games` 加上下限（套 SQL 要先問）。不要再開新的 `xx_daily` 表。舊有自己榜的遊戲用 `PGBoard.legacy` 轉接（畫面不變）。測試 `node _dev/pg-board-test.mjs`。
- **雙榜：自由模式上主榜、每日題是支線**（2026-12-14 定）：新遊戲一律用自由／無盡模式（隨時能玩、隨時能上）送 `PGBoard.submit('<id>', …)` 當主榜；有每日一題的，另送 `PGBoard.submitDaily('<id>', 分數, 元素[, 附加欄位])`＝小榜 `<id>_d`（SQL 代號只准 `[a-z0-9_]`，所以是底線不是 -）。`pg-board.js` 的 GAMES 那筆加 `daily: { what: '今日…' }`（`what` 改寫主榜說明，可加 `x: r => 名字下小字`），`pg_games` 加一列 `<id>_d`（上下限通常同主榜）。有 daily 的遊戲榜上會多「主榜／今日題」分頁，今日題只看今天＋昨日冠軍。示範：`goldfish`。測試會擋：有 daily 卻沒送、SQL 少 `_d` 列。解謎類主榜＝無盡隨機題連解。
- **玩家動線**（2026-12-15 定）：點進來直接玩 → 結算（`pg-board.js` 自動放 3 款推薦＋「全部」；今日題加「明天有新的一題」）→ 玩完 2 局才問加到桌面。**遊戲進行中不准自動跳任何提示**；每款開始畫面都要有「← 回 Playground」。推薦名單是 `pg-board.js` 的 `PICKS`，點擊記在 GoatCounter 事件 `next-<id>`／`next-all`／`install-ask`。
- **離線**（2026-12-15）：根目錄 `sw.js`（網路優先）＋`pwa.js`（註冊並補存這一頁的檔案），首頁、人生、足球直接載入，其他由 `pg-board.js` 帶進來。開過一次的遊戲離線能玩，首頁離線時把沒存過的變暗。`pg.js`／`pg-install.js` 改版號時 `sw.js` 的 `SHELL` 要一起改並把 `C`（和 `pwa.js` 的同名快取）加 1，測試會擋。離線成績存 `pg.queue`（每榜留最好一筆），連網後在首頁或接榜遊戲自動補傳；今日題只有當天補得上。
- **離開聊天 App 的內建瀏覽器**（2026-12-16）：分享網址自動加 `openExternalBrowser=1`（LINE 點開直接用手機瀏覽器，`pg-share.js` 的 `ext`；QR 不加）；在 LINE／FB／IG／Threads 內建瀏覽器打開時，`pg-install.js` 在最上面放一條提示（LINE 和 Android 有一鍵按鈕，會把朋友挑戰帶過去；iPhone 只能教點 ⋯），一碰畫面就收起，GoatCounter 記 `inapp-<app>`／`inapp-open-<app>`。所有 manifest 有 `handle_links: preferred`（Android 已安裝就用 App 開）。
- **共用手感 `pg-juice.js`**（2026-12-15）：音效（合成，不用音檔）、震動、全站靜音 `pg.mute`、`pop`／`shake`／`float` 得分回饋。優化既有遊戲時用 `<script src="../pg-juice.js"></script>` 接上，不要每款重寫；用法寫在檔頭。測試 `node _dev/tests/juice.test.mjs`。
- **共用玩家身分**：排行榜遊戲的暱稱存 `localStorage['pg.nick']`、裝置編號存 `pg.dev`（全站共用，舊的 `xx.nick`／`xx.dev` 會自動搬過來）。新遊戲照 goldfish 的 `devId()`／`myNick()` 寫法。
- **Claude 要管整個 Playground**：不只單一遊戲，首頁、`games.json`、跨遊戲共用規則（暱稱、排行榜、SW 快取、測試 hook）都由 Claude 主動維護；改動前先讀對應 `_dev/CLAUDE.md`，改完跑該遊戲測試再推。
- **全站帳號（2026-12-14，階段一）**：根目錄 `pg.js` 第一次開站自動 Supabase 匿名登入，`PG.jwt()` 拿不到就回公開金鑰（遊戲照常）。**排行榜不用逐款改**：`pg-board.js` 會自動載入 `pg.js`、RPC 帶使用者 JWT；`pg_scores.sql` 的 `pg_submit／pg_board／pg_report` 開頭 `p_device := pg_me(p_device);`（有登入就存帳號 id；舊裝置編號被認領過也換成帳號）——**改 `pg_scores.sql` 時保留這三行**。足球／人生上傳帶 JWT（`fb_careers.uid`、`lives.uid`），小豬鎮由 `town.js` 的 `pgLink()` 驗過裝置金鑰後把角色綁到帳號。帳號頁 `account.html`（綁 Email、登出、刪帳號；刪帳號會掃所有有 `device` 欄位的表）；條款／隱私是全站版，根目錄與 `town/` 各一份內容相同。SQL：`_dev/supabase/pg_account.sql`，回滾實測／套用／回滾 `python3 _dev/tools/pg_sql.py test|apply|rollback`；前端測試 `node _dev/tests/pg.test.mjs`。改 `pg.js` 要把所有 `pg.js?v=` 與 `pg-board.js` 的 `PGV` 一起加 1（測試會擋）。Email 綁定入口 `pg.js` 的 `EMAIL_ON`（真實寄信驗證前 false，`?email=1` 可測）。設計見 side-session-notes `account-plan.md`。
- Supabase：life／football／town／pore／bento／goldfish／boba／pool／chunlian／zombie／golf／claw／breakfast 共用專案 `gerqdagicybtyilihvvm`；SQL 只放在各遊戲的 `_dev/supabase/`，套用要先問使用者。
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
- 剝蝦達人：`node shrimp/_dev/test.mjs`
- 捷運擠車廂：`node metro/_dev/test.mjs`
- 夜市射氣球：`node balloon/_dev/test.mjs`
- 拆快遞箱：`node unbox/_dev/test.mjs`
- 五大聯賽排陣容：`node lineup/_dev/test.mjs`
- 黏地板除膠：`node scrape/_dev/test.mjs`
- 騎車鑽車陣：`node scooter/_dev/test.mjs`
- 珍奶搖搖杯：`node shake/_dev/test.mjs`
- 一刀削蘋果：`node apple/_dev/test.mjs`
- 追垃圾車：`node trash/_dev/test.mjs`
- 高壓洗騎樓：`node wash/_dev/test.mjs`
- 貼膜師傅：`node film/_dev/test.mjs`
- 夜市套圈圈：`node ring/_dev/test.mjs`
- 蔥抓餅快手：`node pancake/_dev/test.mjs`
- 掏耳朵小舖：`node ear/_dev/test.mjs`
- 半夜打蚊子：`node mosquito/_dev/test.mjs`
- 猜多少錢：`node price/_dev/test.mjs`
- 解耳機線：`node wire/_dev/test.mjs`
- 臥底是誰：`node undercover/_dev/test.mjs`
- 你畫我猜：`node draw/_dev/test.mjs`
- 夾娃娃機台主：`node claw/_dev/test.mjs`
- 洗碗槽大作戰：`node dishes/_dev/test.mjs`
- 燒金紙：`node joss/_dev/test.mjs`
- 刮刮樂老闆：`node scratch/_dev/test.mjs`
- 跳房子雞蛋糕：`node eggcake/_dev/test.mjs`
- 一筆畫台灣：`node onestroke/_dev/test.mjs`
- 綁粽子：`node zongzi/_dev/test.mjs`
- 早餐店老闆娘：`node breakfast/_dev/test.mjs`
- 紅綠燈過馬路：`node crossing/_dev/test.mjs`
- 拜月老求籤：`node yuelao/_dev/test.mjs`
- 搶紅包：`node redpacket/_dev/test.mjs`
- 熱炒店喊菜：`node stirfry/_dev/test.mjs`
- 夜市彈珠台：`node pachi/_dev/test.mjs`
- 騎樓停機車：`node parking/_dev/test.mjs`
- 剉冰堆山：`node shaveice/_dev/test.mjs`
- 便利商店補貨：`node restock/_dev/test.mjs`
- 補習班抄筆記：`node notes/_dev/test.mjs`
- KTV 點歌王：`node ktv/_dev/test.mjs`
- 百萬大歌星：`node nextline/_dev/test.mjs`
- 鹽酥雞炸鍋：`node fryer/_dev/test.mjs`
- 鴿子餵食廣場：`node pigeon/_dev/test.mjs`
- 重力迷宮：`node tiltmaze/_dev/test.mjs`
- 陣頭護遶境：`node parade/_dev/test.mjs`
- 鑼鼓打妖：`node drumfight/_dev/test.mjs`
- 檳榔攤包葉：`node betel/_dev/test.mjs`
- 廟口十八仔：`node dice/_dev/test.mjs`
- 蛇的進化：`node snakeevo/_dev/test.mjs`
- 迷你圍棋：`node go9/_dev/test.mjs`（約 30 秒，含 AI 對戰）
- 數獨變體：`node sudoku/_dev/test.mjs`
- 物理拆樓：`node demolish/_dev/test.mjs`
- 畫線物理：`node drawline/_dev/test.mjs`
- 滑冰撞牆：`node iceslide/_dev/test.mjs`
- 寶石地城：`node gemrpg/_dev/test.mjs`
- 電路連線：`node circuit/_dev/test.mjs`
- 戰艦對決：`node battleship/_dev/test.mjs`
- 屋頂跑酷：`node parkour/_dev/test.mjs`（約 10 秒，含搜尋機器人跑 3000m）
- 跳棋：`node tiaoqi/_dev/test.mjs`
- 象棋：`node xiangqi/_dev/test.mjs`（約 25 秒，含 AI 對戰）
- 五子棋：`node gomoku/_dev/test.mjs`（約 30 秒，含 AI 對戰）
- 詞語接龍對戰：`node wordchain/_dev/test.mjs`
- 拼字方塊：`node wordblock/_dev/test.mjs`
- 折紙解謎：`node origami/_dev/test.mjs`
- 魔王城經營：`node dungeonlord/_dev/test.mjs`（約 7 秒，含機器人守城）
- 黑白棋：`node reversi/_dev/test.mjs`（約 40 秒，含 AI 對戰）
- 16 型人格：`node type16/_dev/test.mjs`
- 全站帳號（pg.js、帳號頁、條款隱私）：`node _dev/tests/pg.test.mjs`
- 共用手感：`node _dev/tests/juice.test.mjs`
- 爆米花大亂鬥：`node bomber/_dev/test.mjs`（約 15 秒，含 AI 對戰）
- 夜市攻城戰：`node siege/_dev/test.mjs`（約 2 秒，含 AI 對戰）
- 小吃爬塔：`node cardtower/_dev/test.mjs`（約 5 秒，含機器人爬塔）
- 塔防迷宮：`node towermaze/_dev/test.mjs`（約 1 秒，含機器人守波）
- 廟會自走棋：`node autochess/_dev/test.mjs`（約 3 秒，含機器人打整局）
- 抽籤機：`node lots/_dev/test.mjs`
- 星座命盤占卜：`node astro/_dev/test.mjs`
- 首頁分類與搜尋：`node _dev/tests/home.test.mjs`
