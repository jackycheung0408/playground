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
| `joss/` | 拜拜求籤（拜拜、燒金紙、求籤、擲筊） | `joss/_dev/`（先讀 `joss/_dev/CLAUDE.md`） |
| `dishes/` | 洗碗槽大作戰 | `dishes/_dev/`（先讀 `dishes/_dev/CLAUDE.md`） |
| `scratch/` | 刮刮樂老闆 | `scratch/_dev/`（先讀 `scratch/_dev/CLAUDE.md`） |
| `onestroke/` | 一筆畫台灣 | `onestroke/_dev/`（先讀 `onestroke/_dev/CLAUDE.md`；排行榜 SQL 待套用） |
| `eggcake/` | 跳房子雞蛋糕 | `eggcake/_dev/`（先讀 `eggcake/_dev/CLAUDE.md`；排行榜 SQL 待套用） |
| `zongzi/` | 綁粽子 | `zongzi/_dev/`（先讀 `zongzi/_dev/CLAUDE.md`） |
| `breakfast/` | 早餐店老闆娘 | `breakfast/_dev/`（先讀 `breakfast/_dev/CLAUDE.md`；排行榜 bf_daily 已套用，pg-board 上線後改接） |
| `yuelao/` | 拜月老求籤 | 已併進 `joss/`，只剩轉址頁 |
| `stirfry/` | 熱炒店喊菜 | `stirfry/_dev/`（先讀 `stirfry/_dev/CLAUDE.md`；pg_games 待套用） |
| `pachi/` | 夜市彈珠台 | `pachi/_dev/`（先讀 `pachi/_dev/CLAUDE.md`） |
| `parking/` | 騎樓停機車 | `parking/_dev/`（先讀 `parking/_dev/CLAUDE.md`；排行榜 pg_games SQL 待套用） |
| `restock/` | 便利商店補貨 | `restock/_dev/`（先讀 `restock/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `ktv/` | 節奏舞王 | `ktv/_dev/`（先讀 `ktv/_dev/CLAUDE.md`；pg_games 待套用） |
| `nextline/` | 百萬大歌星 | `nextline/_dev/`（先讀 `nextline/_dev/CLAUDE.md`） |
| `tiltmaze/` | 重力迷宮 | `tiltmaze/_dev/`（先讀 `tiltmaze/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `parade/` | 陣頭護遶境 | `parade/_dev/`（先讀 `parade/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `drumfight/` | 鑼鼓打妖 | `drumfight/_dev/`（先讀 `drumfight/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `betel/` | 檳榔攤包葉 | `betel/_dev/`（先讀 `betel/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `dice/` | 擲骰子 | `dice/_dev/`（先讀 `dice/_dev/CLAUDE.md`） |
| `snakeevo/` | 貪食蛇 | `snakeevo/_dev/`（先讀 `snakeevo/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `go9/` | 迷你圍棋 | `go9/_dev/`（先讀 `go9/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `sudoku/` | 數獨 | `sudoku/_dev/`（先讀 `sudoku/_dev/CLAUDE.md`） |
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
| `miner/` | 黃金礦坑 | `miner/_dev/`（先讀 `miner/_dev/CLAUDE.md`） |
| `stairs/` | 下樓梯 | `stairs/_dev/`（先讀 `stairs/_dev/CLAUDE.md`） |
| `volley/` | 胖胖打排球 | `volley/_dev/`（先讀 `volley/_dev/CLAUDE.md`） |
| `fly/` | 撞飛阿飛 | `fly/_dev/`（先讀 `fly/_dev/CLAUDE.md`） |
| `snow/` | 雪地大亂戰 | `snow/_dev/`（先讀 `snow/_dev/CLAUDE.md`） |
| `mines/` | 踩地雷 | `mines/_dev/`（先讀 `mines/_dev/CLAUDE.md`） |
| `bubble/` | 彈珠泡泡 | `bubble/_dev/`（先讀 `bubble/_dev/CLAUDE.md`） |
| `marble/` | 石獅射珠 | `marble/_dev/`（先讀 `marble/_dev/CLAUDE.md`） |
| `bigfish/` | 海底大胃王 | `bigfish/_dev/`（先讀 `bigfish/_dev/CLAUDE.md`） |
| `freecell/` | 新接龍 | `freecell/_dev/`（先讀 `freecell/_dev/CLAUDE.md`） |
| `hearts/` | 傷心小棧 | `hearts/_dev/`（先讀 `hearts/_dev/CLAUDE.md`） |
| `brawl/` | 街頭小英雄 | `brawl/_dev/`（先讀 `brawl/_dev/CLAUDE.md`） |
| `tank/` | 鐵殼小隊 | `tank/_dev/`（先讀 `tank/_dev/CLAUDE.md`） |
| `beans/` | 小貓偷魚乾 | `beans/_dev/`（先讀 `beans/_dev/CLAUDE.md`） |
| `blocks/` | 拼花磚 | `blocks/_dev/`（先讀 `blocks/_dev/CLAUDE.md`） |
| `brick/` | 敲磚仔 | `brick/_dev/`（先讀 `brick/_dev/CLAUDE.md`） |
| `crates/` | 廟口搬供品 | `crates/_dev/`（先讀 `crates/_dev/CLAUDE.md`） |
| `estate/` | 寶島地產王 | `estate/_dev/`（先讀 `estate/_dev/CLAUDE.md`） |
| `squad/` | 路人戰隊 | `squad/_dev/`（先讀 `squad/_dev/CLAUDE.md`；pg_games SQL 待套用） |
| `lots/` | 抽籤機（工具，無排行榜） | `lots/_dev/`（先讀 `lots/_dev/CLAUDE.md`） |
| `xingming/` | 姓名學（占卜，無排行榜） | `xingming/_dev/`（先讀 `xingming/_dev/CLAUDE.md`） |
| `astro/` | 星座命盤占卜（占卜，無排行榜） | `astro/_dev/`（先讀 `astro/_dev/CLAUDE.md`） |
| `palm/` | 手相描線館（占卜，無排行榜） | `palm/_dev/`（先讀 `palm/_dev/CLAUDE.md`） |
| `type16/` | 16 型人格（趣味測驗） | `type16/_dev/`（先讀 `type16/_dev/CLAUDE.md`；無排行榜） |
| `tarot/` | 塔羅抽牌（占卜，無排行榜） | `tarot/_dev/`（先讀 `tarot/_dev/CLAUDE.md`） |
| `relax/` | 療癒小舖（掏耳朵、粉刺、貼膜、刮地板、洗騎樓、拆箱合一） | `relax/_dev/`（先讀 `relax/_dev/CLAUDE.md`；合輯入口，無排行榜） |
| `fair/` | 夜市遊戲攤（夜市撈撈樂、夜市射氣球、夜市套圈圈、夾娃娃機台主、夜市彈珠台） | `fair/_dev/`（先讀 `fair/_dev/CLAUDE.md`；合輯入口，無排行榜） |
| `defend/` | 守城（跳跳殭屍攻菜園、陣頭護遶境、塔防迷宮、魔王城經營） | `defend/_dev/`（先讀 `defend/_dev/CLAUDE.md`；合輯入口，無排行榜） |
| `pick/` | 抽籤擲骰（擲骰子、抽籤機） | `pick/_dev/`（先讀 `pick/_dev/CLAUDE.md`；合輯入口，無排行榜） |
| `runner/` | 街頭跑酷（騎車鑽車陣、追垃圾車、屋頂跑酷） | `runner/_dev/`（先讀 `runner/_dev/CLAUDE.md`；合輯入口，無排行榜） |
| `chess/` | 棋館（五子棋、圍棋、黑白棋、跳棋、象棋） | `chess/_dev/`（先讀 `chess/_dev/CLAUDE.md`；合輯入口，無排行榜） |
| `fortune/` | 算命館（星座命盤、16 型、手相、姓名學、塔羅） | `fortune/_dev/`（先讀 `fortune/_dev/CLAUDE.md`；合輯入口，無排行榜） |
| `stall/` | 夜市攤販（食物類都併在這） | `stall/_dev/`（先讀 `stall/_dev/CLAUDE.md`；合輯入口，無排行榜） |
| `chordbook/` | 和弦室 | 正本仍在 `~/Documents/chordbook`（有 Suno 同步排程，暫不搬） |

- 改哪款遊戲之前，先讀那款的 `_dev/CLAUDE.md`。
- 網頁檔放 `<遊戲>/`；不該公開或用不到的東西（SQL、測試、工具、文件、node_modules）放 `<遊戲>/_dev/`。
- **新增遊戲**：開新資料夾 `<遊戲>/`（同樣規則），在根目錄 `games.json` 加一筆（名稱、代號、說明、分類、網址、新增日期；`line` 寫 12 字內的一句玩法；每日一題的加 `daily` 欄位，封面就會標「今日」；`cat` 是 1–2 個分類的陣列，只能用 `index.html` 的 `PGFind.CATS` 那 9 個（2026-12-28 由 15 類併成 11 類，12-29 占卜併進療癒、棋類併進策略，不要再細分；一類至少 3 款）；`kw` 選填，放搜尋別名，用空格分開）。首頁卡片、分類標籤、NEW 標記、機台數、隨機選都自動從它生成；封面 `covers/<id>.webp`（360×360）一律用街機像素風，在 `_dev/covers/` 最後一個字母檔加一筆 `def('<id>','標題/第二排','配色',背景,圖層…)`，跑 `node _dev/covers/build.mjs <id>` 產生（零件：`kit.js` 的 man／face／star／ttl），看過圖再推；在 `games.json` 填 `image`（使用者 2026-12-28 定，取代舊的遊戲截圖封面）；另改 `manifest.webmanifest` 與 `index.html` 的 meta 描述。
- **併進別款**（2026-12-28）：再併一組用 `python3 _dev/tools/new_hub.py _dev/tools/specs/hub-<id>.json`（一次產生點選頁並登記，例子 `hub-fair.json`）。`games.json` 標 `"in":"<主遊戲id>"` 的遊戲首頁不單獨列，資料夾、網址、存檔都留著；**搜尋時會直接列出子遊戲**（標「在『合輯』裡」，2026-12-31），只剩轉址頁的加 `"gone": true` 就不列；主遊戲的 `kw` 要含它的名字。食物類新遊戲一律併進 `stall/`、廟宇求籤類併進 `joss/`、療癒紓壓類併進 `relax/`、算命類併進 `fortune/`、棋類併進 `chess/`、跑酷閃避類併進 `runner/`、抽籤、擲骰這類幫忙決定的工具併進 `pick/`、塔防守城類併進 `defend/`、夜市遊戲類併進 `fair/`，不用再問。**集成類的開始畫面要直接列出每一種讓玩家點**（使用者 2026-12-28），不藏第二層；子遊戲的返回連結由 `pg-board.js` 的 `HUBS` 改成回合輯頁，新併進 stall／relax 的要加進去。**同樣功能的不要再拆成好幾款**（使用者 2026-12-28）：新點子先看能不能做成現有遊戲的一種玩法。
- **搜尋與分享預覽自動產生**（2026-12-15）：`_dev/tools/seo.mjs` 在 Cloudflare 建置時由 `games.json` 產生 `robots.txt`、`sitemap.xml`、首頁 JSON-LD，並把遊戲頁缺的 canonical／og／twitter 標籤補進 `_site`（原始檔不動，自己寫好的保留）。新遊戲只要 `games.json` 的 `line`／`desc`／`image` 填齊；pre-push 會跑 `node _dev/tests/seo.test.mjs` 擋漏。宣傳草稿在 `_dev/docs/promo.md`。
- **結算分享**（2026-12-15 使用者定）：`PGBoard.submit／submitDaily` 自動放一顆「分享」（沒用 submit 的呼叫 `PGBoard.shareRow('<id>', 分數, 元素)`），送出 1080×1350 圖（有 QR、有取暱稱就放）＋玩笑句＋`?vs=分數` 網址（今日題加 `&d=月日`；暱稱不進網址）。朋友點開先看到「朋友 872 分，換你挑戰」，打完顯示輸贏、鈕變「回敬朋友」；過期今日題不比分；網址的分數可被改，只顯示、不進榜。破個人紀錄（`pg.best`）時分享鈕變醒目。圖、小窗、每款玩笑句在 `pg-share.js`（新遊戲要在 `LINES` 加一句、不寫真實品牌，測試會擋漏；改檔要把 `PSV`、首頁與 `sw.js` 的 `?v=` 一起加 1）。遊戲自己的成品圖設 `PGBoard.pics.<id> = () => canvas`，會自動裝框加 QR。畫面已有文字為「分享」或「分享成績」的按鈕就不重複放（約 24 款舊的待換成共用鈕）。越少越好的新榜要把代號加進 `pg-board.js` 的 `LOW`（測試會和 SQL 比對）。
- **畫風：封面像素、遊戲畫面清楚**（使用者 2026-12-28 定）：`covers/` 封面用 Capcom 街機那種像素風（原創角色與標題，不抄原作；2026-12-28 全站 82 款已換完，產生工具 `_dev/covers/`）；**遊戲裡面不要做成低解析像素畫**（畫在縮小的畫布再放大、`imageSmoothingEnabled=false`、`pg-pxart.js`），像素太低會影響體驗，一律用裝置原生解析度平滑繪製。2026-12-27～28 被重畫成像素的 8 款已全部改回清楚（relax、stall 直接玩原版；dishes、joss、tiltmaze、pachi、drumfight、ktv 保留新玩法、重畫畫面）。要精緻場景用根目錄 `pg-hd.js`（用法在檔頭，範例 `joss/index.html`），不要再用 `pg-pxart.js`。原本就是像素風的小豬鎮、人生、跳跳殭屍、撞球間不在此限。
- **首頁是「歡迎頁風」**（使用者 2026-12-31 選）：像終端機工具的開場畫面，一律深色、等寬字；上方歡迎框（招呼語、像素字標 PLAYGROUND、帳號、隨機、依情境各推一款的三列：接著玩／新手推薦、今日挑戰、找朋友玩，名單在 `PGFind.tips`，不要改回遊戲清單，封面牆已經有了）＋「>」搜尋列＋「/分類」＋封面。標誌只用 Playground 字樣，不放吉祥物。樣式在 `index.html` 樣式表最後一段。
- **有兩個 Claude 帳號共編這個 repo**：動手前先 `git pull`，一款做完就推，不要改對方正在做的遊戲。
- **新遊戲做完就上架**（使用者 2026-12-10 定）：新遊戲做好、測試通過後，直接加首頁卡片並推上 main，不用再問。只適用新遊戲上架；套 Supabase SQL、改既有遊戲仍照原規則先問。
- **全球排行榜一律用 pg-board**（2026-12-13 定）：全站共用一張 `pg_scores`（每款×每天×每裝置留最佳）＋設定表 `pg_games`（分數上下限、越低越好）。新遊戲：`<script src="../pg-board.js" defer></script>`，結算時 `PGBoard.submit('<id>', 分數或 null, 結算畫面某元素)`（null＝這局不上榜），在 `pg-board.js` 的 `GAMES` 加一筆、在 `_dev/supabase/pg_scores.sql` 的 `pg_games` 加上下限（套 SQL 要先問）。不要再開新的 `xx_daily` 表。舊有自己榜的遊戲用 `PGBoard.legacy` 轉接（畫面不變）。測試 `node _dev/pg-board-test.mjs`。
- **雙榜：自由模式上主榜、每日題是支線**（2026-12-14 定）：新遊戲一律用自由／無盡模式（隨時能玩、隨時能上）送 `PGBoard.submit('<id>', …)` 當主榜；有每日一題的，另送 `PGBoard.submitDaily('<id>', 分數, 元素[, 附加欄位])`＝小榜 `<id>_d`（SQL 代號只准 `[a-z0-9_]`，所以是底線不是 -）。`pg-board.js` 的 GAMES 那筆加 `daily: { what: '今日…' }`（`what` 改寫主榜說明，可加 `x: r => 名字下小字`），`pg_games` 加一列 `<id>_d`（上下限通常同主榜）。有 daily 的遊戲榜上會多「自由模式（或限時連解）／今日挑戰」分頁，今日題只看今天＋昨日冠軍。示範：`goldfish`。主榜不是自由模式的（目前只有 `golf`）另開 `<id>_f`：`GAMES.<id>.free`＋`PGBoard.submit('<id>_f', …)`＋`pg_games` 一列。測試會擋：有 daily 卻沒送、SQL 少 `_d` 列。解謎類主榜＝無盡隨機題連解。
- **模式名稱全站統一**（2026-12-28 使用者定）：入口按鈕只寫「自由模式」「限時連解」「今日挑戰」，不加括號說明，也不對玩家寫「主榜／小榜／上榜／今日題／今日一題」；榜單分頁同名（取自 `pg-board.js` 的 `what`，「・」後面只放「越少越好」這種提示）。
- **玩家動線**（2026-12-15 定）：點進來直接玩 → 結算（`pg-board.js` 自動放 3 款推薦＋「全部」；今日題加「明天有新的一題」）→ 玩完 2 局才問加到桌面。**遊戲進行中不准自動跳任何提示**；每款開始畫面都要有「← 回 Playground」。推薦名單是 `pg-board.js` 的 `PICKS`，點擊記在 GoatCounter 事件 `next-<id>`／`next-all`／`install-ask`。
- **離線**（2026-12-15）：根目錄 `sw.js`（網路優先）＋`pwa.js`（註冊並補存這一頁的檔案），首頁、人生、足球直接載入，其他由 `pg-board.js` 帶進來。開過一次的遊戲離線能玩，首頁離線時把沒存過的變暗。`pg.js`／`pg-install.js` 改版號時 `sw.js` 的 `SHELL` 要一起改並把 `C`（和 `pwa.js` 的同名快取）加 1，測試會擋。離線成績存 `pg.queue`（每榜留最好一筆），連網後在首頁或接榜遊戲自動補傳；今日題只有當天補得上。
- **離開聊天 App 的內建瀏覽器**（2026-12-16）：分享網址自動加 `openExternalBrowser=1`（LINE 點開直接用手機瀏覽器，`pg-share.js` 的 `ext`；QR 不加）；在 LINE／FB／IG／Threads 內建瀏覽器打開時，`pg-install.js` 在最上面放一條提示（LINE 和 Android 有一鍵按鈕，會把朋友挑戰帶過去；iPhone 只能教點 ⋯），一碰畫面就收起，GoatCounter 記 `inapp-<app>`／`inapp-open-<app>`。所有 manifest 有 `handle_links: preferred`（Android 已安裝就用 App 開）。
- **新做小型 canvas 遊戲**（2026-12-29）：外殼用根目錄 `pg-arcade.js`（開始／暫停／結算／排行榜／觸控，用法在檔頭），登記用 `python3 _dev/tools/new_game.py _dev/tools/specs/<id>.json`（一次改完 games.json、首頁顏色、pg-board、pg-share、SQL、pre-push、本檔與版號，並產生頁面；例子看 `specs/`）。自己只寫 `core.js`（規則）、`app.js`（畫面，含 `window.__icon`）、`_dev/`、封面。多款同時做時：各自只放 `<id>/`、`specs/<id>.json`、封面 `_dev/covers/<id>.js`、`covers/<id>.webp`，頁面用 `new_game.py … --page` 產生、先不登記；登記由一個對話依序跑。圖示 `node _dev/tools/icons.mjs <id> <port>`。**復古重製的畫風照原作年代的感覺，先看實況影片再畫；角色、名字、圖一律原創**（使用者 2026-12-29）。
- **每局要有隨機感**（使用者 2026-12-30）：自由模式每局用隨機種子換關卡，再抽一個「本局狀況」（`TWISTS`：至少 6 種＋約四分之一平常日、不連續重複、開局橫幅 2 秒不擋操作、分數旁和結算顯示名稱）。每種狀況用機器人測，分數中位數要在平常日的 0.75～1.3 倍，數字寫進 `_dev/twist.md` 或 `parity.md`。每日挑戰一律不套用、內容不能變。已做 16 款：tank、beans、brick、bubble、marble、squad、golf、towermaze、zombie、dungeonlord、breakfast、stirfry、pancake、metro、goldfish、scooter；新遊戲比照。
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
- 夜市遊戲攤：`node fair/_dev/test.mjs`
- 守城：`node defend/_dev/test.mjs`
- 抽籤擲骰：`node pick/_dev/test.mjs`
- 街頭跑酷：`node runner/_dev/test.mjs`
- 棋館：`node chess/_dev/test.mjs`
- 算命館：`node fortune/_dev/test.mjs`
- 療癒小舖：`node relax/_dev/test.mjs`
- 拜拜求籤：`node joss/_dev/test.mjs`（含求籤規則）
- 刮刮樂老闆：`node scratch/_dev/test.mjs`
- 跳房子雞蛋糕：`node eggcake/_dev/test.mjs`
- 一筆畫台灣：`node onestroke/_dev/test.mjs`
- 綁粽子：`node zongzi/_dev/test.mjs`
- 早餐店老闆娘：`node breakfast/_dev/test.mjs`
- 熱炒店喊菜：`node stirfry/_dev/test.mjs`
- 夜市彈珠台：`node pachi/_dev/test.mjs`
- 騎樓停機車：`node parking/_dev/test.mjs`
- 便利商店補貨：`node restock/_dev/test.mjs`
- 節奏舞王：`node ktv/_dev/test.mjs`
- 百萬大歌星：`node nextline/_dev/test.mjs`
- 重力迷宮：`node tiltmaze/_dev/test.mjs`
- 陣頭護遶境：`node parade/_dev/test.mjs`
- 鑼鼓打妖：`node drumfight/_dev/test.mjs`
- 檳榔攤包葉：`node betel/_dev/test.mjs`
- 擲骰子：`node dice/_dev/test.mjs`
- 貪食蛇：`node snakeevo/_dev/test.mjs`
- 迷你圍棋：`node go9/_dev/test.mjs`（約 30 秒，含 AI 對戰）
- 數獨：`node sudoku/_dev/test.mjs`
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
- 夜市攤販：`node stall/_dev/test.mjs`
- 全站帳號（pg.js、帳號頁、條款隱私）：`node _dev/tests/pg.test.mjs`
- 共用手感：`node _dev/tests/juice.test.mjs`
- 爆米花大亂鬥：`node bomber/_dev/test.mjs`（約 15 秒，含 AI 對戰）
- 夜市攻城戰：`node siege/_dev/test.mjs`（約 2 秒，含 AI 對戰）
- 小吃爬塔：`node cardtower/_dev/test.mjs`（約 5 秒，含機器人爬塔）
- 塔防迷宮：`node towermaze/_dev/test.mjs`（約 1 秒，含機器人守波）
- 廟會自走棋：`node autochess/_dev/test.mjs`（約 3 秒，含機器人打整局）
- 黃金礦坑：`node miner/_dev/test.mjs`
- 下樓梯：`node stairs/_dev/test.mjs`
- 胖胖打排球：`node volley/_dev/test.mjs`
- 撞飛阿飛：`node fly/_dev/test.mjs`
- 雪地大亂戰：`node snow/_dev/test.mjs`
- 踩地雷：`node mines/_dev/test.mjs`
- 彈珠泡泡：`node bubble/_dev/test.mjs`
- 石獅射珠：`node marble/_dev/test.mjs`
- 海底大胃王：`node bigfish/_dev/test.mjs`
- 新接龍：`node freecell/_dev/test.mjs`
- 傷心小棧：`node hearts/_dev/test.mjs`
- 街頭小英雄：`node brawl/_dev/test.mjs`
- 鐵殼小隊：`node tank/_dev/test.mjs`
- 小貓偷魚乾：`node beans/_dev/test.mjs`
- 拼花磚：`node blocks/_dev/test.mjs`
- 敲磚仔：`node brick/_dev/test.mjs`
- 廟口搬供品：`node crates/_dev/test.mjs`
- 寶島地產王：`node estate/_dev/test.mjs`
- 路人戰隊：`node squad/_dev/test.mjs`（約 3 秒，含機器人打整局）
- 抽籤機：`node lots/_dev/test.mjs`
- 星座命盤占卜：`node astro/_dev/test.mjs`
- 姓名學：`node xingming/_dev/test.mjs`
- 手相描線館：`node palm/_dev/test.mjs`
- 塔羅抽牌：`node tarot/_dev/test.mjs`
- 首頁分類與搜尋：`node _dev/tests/home.test.mjs`
