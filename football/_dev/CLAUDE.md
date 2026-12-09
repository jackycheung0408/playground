# 足球員模擬器（football-life）

> **2026-12-09 起的結構（以這段為準，下面舊文的路徑和網址照這裡換算）**
> - 正本只有一份：`jackycheung0408/playground` repo（本機 `~/Documents/sim-games/playground`）的 `football/`。舊 repo 已封存，不要再改。
> - 網頁檔在 `football/`；SQL、測試、工具、這份文件在 `football/_dev/`（底線開頭，GitHub Pages 不會發布）。
> - 下面提到的 `supabase/`、`tests/`、`test/`、`tools/`、`docs/` 一律讀成 `football/_dev/…`；網址一律是 `https://jackycheung0408.github.io/playground/football/`。
> - 測試：在 playground 根目錄跑 `node football/_dev/test/run.js 12`（push 前 hook 會自動跑）。

純靜態網站，推到 main 就由 GitHub Pages 部署：https://jackycheung0408.github.io/football-life/

> 這個遊戲和另外兩個已拆成各自的 GitHub repo（2026-11 拆分；原本同在 `jackycheung0408/life-simulator`）：
> - 小豬鎮（含入口導覽頁）：`jackycheung0408/life-simulator`，網址 `https://jackycheung0408.github.io/life-simulator/town/`（網址不變，玩家從主畫面開 web app）
> - 足球員模擬器：`jackycheung0408/football-life`，網址 `https://jackycheung0408.github.io/football-life/`
> - 人生模擬器：`jackycheung0408/life-sim`，網址 `https://jackycheung0408.github.io/life-sim/`
> 三個遊戲共用同一個 Supabase 專案 `gerqdagicybtyilihvvm`（各 repo 的 `supabase/` 只放自己那一份 SQL，見 `docs/supabase-shared.md`）和同一個網站網域（`jackycheung0408.github.io`，所以瀏覽器的 localStorage 存檔跨 repo 仍共用；各遊戲的鍵都有前綴 `life-`／`fb-`／`town-`，不要改名）。

## 檔案分工
- `js/data.js`：國家、聯賽、球會、能力（FACE／DPW 權重、ovr、rateAt、value）、發育曲線 `DEVC`／`devFrac`、存檔版本常數 `SAVE_VER`、`newPlayer`
- `js/events.js`：問答視窗 ask、關鍵時刻、機率動畫、訓練成長
- `js/career.js`：每季流程 season、轉會、國家隊、同世代球星（STARS、LEGENDS、STAR_BORN）、真實足壇大事（REAL_EV、REAL_WC）
- `js/auto.js`：自動抉擇（風格 `fb-autostyle`：平衡／穩健／進取／隨性／依性格；`autoScore` 依選項副標的成功率、實力差、年薪變化打分；重大抉擇 `autoIsMajor` 彈 8 秒倒數卡片 `autoCard`，`fb-automajor=quiet` 為全自動；回顧存 `p.autoLog`（上限 40）並顯示在結局證書 `autoReviewHtml`）。自動時機率與手動完全相同
- `js/ui.js`：畫面、陣容、場上意向、報表
- `js/home.js`：首頁（玩法、天賦卡 `RARITY` 與抽卡保底、搜尋 picker、捏人、出生年份、存檔與 `migrate`）
- 測試：`node test/run.js`（pre-push hook 會自動跑，要看到「✅ 全部通過」）

## 規則
- 足球發育曲線：新球員（`p.dev=1`）能力上限 = `p.pot × devFrac`（`data.js` 的 `DEVC`，13 歲 72% → 27 歲 100%，`bloom` 早熟晚熟平移 1.5×年），舊存檔沒有 `dev` 旗標維持原上限。天賦卡 `RARITY`：銅45%(52–65)／銀33%(63–75)／金17%(73–86)／傳奇5%(85–95)，3 張至少 1 張銀以上。
- 改了 js／css，要把 `index.html` 裡對應的 `?v=N` 加 1（快取）
- 舊存檔要能繼續玩；平衡改動用 `js/home.js` 的 migrate（`SAVE_VER` 常數在 `data.js`，`newPlayer` 建新角色直接寫成最新版，所以新角色不會被 migrate 補；要補舊存檔就把 `SAVE_VER` 加 1，並讓 migrate 的新規則只對 `ver` 比它小的存檔跑一次）
- 球員一律用英文名字
- 改 CSS 後確認大括號有配對（曾因多一個 `.ctrl{` 讓後面所有樣式失效）
- 互動一律用按鈕，不要用超連結
- 要擬真，不要偏袒玩家
- 回覆用繁體中文，簡短
- 需要使用者核准的步驟（套用正式站 SQL、對正式站資料庫寫入、建立或刪除 repo、推送別的 repo）一律用 AskUserQuestion 給按鈕（「可以，執行」「先不要」），不要要他打字；按鈕要由使用者本人點
- 改了檔案分工、部署流程或規則，就順手更新這份 CLAUDE.md（使用者不想手動維護）
- Supabase 專案 gerqdagicybtyilihvvm（三個遊戲共用）；SQL 放在 `supabase/`

## 足球：人生主線與排行榜上傳（2026-11-10）
- `career.js` 末尾 `SAGA`／`sagaOf(p)`／`SAGA_EV`／`sagaYear`：依出道年齡、傷病、轉會、國家隊、背景、性格判定主線（青訓天才、大器晚成、傷病重生、浪子漂泊、忠誠一線隊、國家隊支柱、爭議人物、球場領袖、平凡之路，沒踢上職業則另有傷病夢碎、為家庭轉身等）；結局稱號前綴主線名（`finish()`），每人生同一事件不重複、每 3 年最多一件。
- 排行榜上傳：`ui.js` 的 `uploadCareer`／`flushUp`，結局一律進佇列 `fb-upq`（含沒踢上職業的），`fb-upd` 以 `p.id` 去重，送太快（60 秒限制）等 62 秒、網路失敗 30 秒自動重試；進球／冠軍先依 SQL `fb_sane` 夾住。`playHit("finish")` 不再排除自動播放。

### 2026-11-16 足球矛盾審查後的修正（排行榜 SQL 已套用到正式站並驗證）
- **排行榜出生年範圍**：前端出生年 1950～2026、傳奇球星最早 1940，所以 `supabase/leaderboard.sql` 的 `born`／`died` 檢查放寬成 1900 起（`born` 1900～2100、`died` 1900～2250）；舊表的限制用 `do $$` 區塊從 `pg_constraint` 找出單欄位的 born／died 檢查再重建（名稱不一定叫 `fb_careers_born_check`）。**已在 2026-11-16 套用到正式站**（只跑檔案裡的 `do $$` 限制重建區塊和 `fb_guard` 函式；唯讀查詢確認 `born` 1900～2100、`died` 1900～2250、`fb_sane` 沒動、`fb_guard` 有 `duplicate`；在會 `raise exception` 回滾的 `do` 區塊裡寫入 1940 年出生的測試列成功、重複列被擋，表內仍是原本的 21 筆，沒有殘留測試資料）；前端被拒時的提示已改成「數字超出排行榜收錄範圍（不是你違規）」（`ui.js` `flushUp`，依 `e.code=="23514"`）。
- **上傳列防壞數字**：`ui.js` 的 `upRow` 用 `upN` 把 NaN／undefined 換成 0 並取整（`score` 是 int 欄位，小數會被伺服器拒），`node test/run.js` 檢查每個欄位都在 SQL 限制內。已上傳清單 `fb-upd` 不再只留 200 筆（改 5000）；SQL 的 `fb_guard` 擋「同一裝置、名字、出生死亡年、出賽、進球、分數都一樣」的重複（例外訊息 `duplicate`），前端把 `duplicate` 當成已上傳；沒加 `pid` 欄位（避免前端比 SQL 先上線時整個上傳壞掉）。
- **存檔版本**：`newPlayer` 的 `ver` 引用 `SAVE_VER`（定義在 `data.js`）。migrate 規則各自有版本：ver<2 才做「能力差距收斂＋年薪重算」、ver<3 才做「天賦能力平均化」，而且同一次載入裡 ver1 存檔做了差距收斂就不再疊加天賦平均化。測試在 `test/run.js`（取出 `home.js` 的 migrate 單獨跑）。
- **能力邊界**：`rateAt` 夾在 1～99（換位置適應扣分最多 −6，剛起步的孩子可能減成負數）；`wageOf` 的「能力 − 球隊強度」夾在 ±30（避免極端指數）；`retireCheck` 的 `p.clubObj` 防空。
- **主線**：`sagaOf` 對沒踢上職業的人（`!p.debut`）不套用職業主線（傷病重生、爭議人物…），只會落到傷病夢碎、為家庭轉身等結局型主線；分數相同時照 `prodigy > late > injury > nomad > loyal > hero > rebel > leader` 的宣告順序決定，不隨機。
- **2026 世界盃**：`REAL_WC[2026]` 冠軍＝西班牙（決賽延長賽 1-0 擊敗阿根廷，ESPN、NPR 等報導一致）；`REAL_EV[2026]` 的文字也補了結果。`REAL_LAST` 仍是 2026（之後的年份走隨機的 `WORLD` 大事）。

## 改檔習慣
- 中文 Python heredoc 容易出現編碼錯誤：先寫成 .py 檔，再用 `exec(compile(open(f,encoding="utf-8").read(),"p","exec"))` 執行
- 小改動不用開瀏覽器驗證；邏輯改動才在推上去之後檢查線上版

