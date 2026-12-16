# 紅綠燈過馬路（crossing）
網址 https://playgroundtw.com/crossing/

## 檔案
- `core.js`：規則（路口生成、號誌、車流、危險源、碰撞、計分、每日種子），純邏輯，測試直接拿來跑。
- `app.js`：canvas 畫面、按住走／放開停、音效震動、存檔、排行榜呼叫位置。
- `index.html`：外殼與 CSS。`sw.js` 改了快取清單才把 `C` 加 1。
- 測試：`node crossing/_dev/test.mjs`（路口大小、綠燈夠走、每日可重現、一直走會死、看車機器人平均過 12 個路口以上、分數上限）。
- 圖示：`python3 crossing/_dev/tools/make-icons.py`。

## 玩法（使用者 2026-12-13 定）
- 單指：按住畫面走、放開停。3 顆愛心，被撞退回上一個安全處（人行道／安全島）。
- 危險源：左轉車（對向車道、閃方向燈）、搶黃燈機車（綠燈剛亮）、外送員（任何車道）、推車阿伯（迎面走來，碰到會卡 0.9 秒）。
- 路口越走越寬（2→6 車道、可能有安全島），綠燈餘裕越來越少。
- 無盡模式（隨機）＋今日挑戰（種子 `crossing-台灣日期`）。分數＝走了幾公尺。

## 規則
- localStorage：`cr.set`、`cr.best`、`cr.dbest`；暱稱／裝置共用 `pg.nick`／`pg.dev`。
- 排行榜：**改用全站共用 pg_scores／pg-board.js**（另一個 session 在做），不寫遊戲專屬 SQL。`app.js` 結算時呼叫 `submitScore({score, crossed, hits, mode})`，pg-board.js 上線後在 index.html 載入它、照它的 API 接上即可。合理上限：score ≤ crossed×24＋24。

## 手感（2026-12-16）
- 靜音走 `pg-juice.js`（`pg.mute`，舊 `cr.set.snd=false` 會轉進去），震動走 `PGJuice.buzz`；撞到晃 HUD、過路口彈跳＋飄「+公尺」；成品圖 `PGBoard.pics.crossing`；結算「再走一次」在榜單上面。320×568 驗過。
