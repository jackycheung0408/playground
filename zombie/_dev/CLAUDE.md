# 跳跳殭屍攻菜園（zombie/）

> 網址 https://playgroundtw.com/zombie/

原創像素風「反向塔防」：玩家當進攻方，燒冥紙派台式跳跳殭屍，攻破阿嬤菜園的蔬菜，打破 5 個醬菜甕。
**只做同類型玩法**：不可用《植物大戰殭屍》的名字、角色、畫風、音樂或關卡（測試會擋原作名稱）。角色、像素圖、文字都是原創。

## 檔案
- `engine.js`：純邏輯（UMD：瀏覽器 `window.ZB`、Node `require`；不能碰 DOM）。兵種 `UNITS`、蔬菜 `VEGS`、符咒 `SKILLS`、15 關 `LEVELS`、無盡 `ENDLESS`、`Game` 類別。改了要把 index.html 的 `engine.js?v=N` 加一。
- `index.html`：畫面（canvas 戰場、像素圖 `SPR`／`PAL` 16×16 字串、WebAudio 音效、選單／選關／結算／圖鑑、排行榜）。
- `sw.js`：網路優先、不快取 Supabase；殼的檔案改了把 `zombie-vN` 加一。
- `_dev/bot.mjs`：機器人玩家（測試、調平衡共用）。`_dev/tools/tune.mjs` 印每關最低過關預算；`_dev/tools/make-icons.py` 從 index.html 的像素圖重畫圖示。
- `_dev/test.mjs`：`node zombie/_dev/test.mjs`（push 前 hook 會跑）。
- `_dev/supabase/zb_endless.sql`：無盡模式排行榜（`zb_submit`／`zb_board`／`zb_report`，每台裝置留歷史最高）。2026-12-09 已套用（Management API，見 `town/_dev/tools/sql`）；之後再改也要先問使用者。

## 玩法（使用者定案 2026-12-09）
- 15 關＋無盡模式（過第 15 關解鎖），8 種殭屍、9 種蔬菜、3 張符咒（定身／疾行／天雷），像素風，點卡片＋點路出兵。
- 座標：y＝離醬菜甕的距離，菜園 row 0～5（row 0 貼著甕），殭屍從 `SPAWN` 往 0 跳；地圖字串由上（墳山）到下（甕）。
- 輸：場上沒殭屍、冥紙又不夠最便宜的兵。星星：剩冥紙 ≥3 成 3★、≥1.5 成 2★。
- 每關預算＝機器人最低過關預算 ×1.25 左右（改數值後跑 `tune.mjs`，測試要求機器人每關都打得贏）。
- 無盡分數 `endlessScore`＝100×破甕＋2×蔬菜賞金＋150×rounds×(rounds+1)；**改計分或蔬菜賞金上限（75）要一起改 SQL 的 `zb_sane`**，測試會抓。
- localStorage：`zb.prog`（各關星數）、`zb.best`、`zb.settings`；暱稱／裝置用全站 `pg.nick`／`pg.dev`。
- 回覆用繁體中文，簡短。

## 手感優化（2026-12-16）
- 接 `pg-juice.js`：音效鈕改走全站 `pg.mute`；破甕／爆炸晃動戰場並震動、輸贏連震三下；過關星星與無盡分數彈跳；`PGBoard.pics.zombie` 成品圖（無盡分數、破園、破甕）。HUD 按鈕 44px。sw `zombie-v3`。

## 隨機陣型與本局狀況（2026-12-30）
- 過關過的關重玩換陣型（`remix`、`REMIX_BUDGET`，改關卡或數值後跑 `tune.mjs --remix` 重算）；無盡模式每局抽狀況（`TWISTS`）。說明與數字表在 `_dev/twist.md`。engine `v=3`、sw `zombie-v6`。
