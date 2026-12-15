# 五大聯賽排陣容
由私有 repo gas-futbolmanager（Apps Script 後端）的功能重做。
- `../logic.js` 純邏輯（陣型、合適度、自動排、連結編碼）；`../index.html` 介面；`../players.json` 名單（產生的，不要手改）。
- 更新名單：`node lineup/_dev/tools/refresh.mjs`（ESPN，免金鑰；資料不完整不會覆蓋）。中文隊名、國籍、細分位置、預設陣型在 `names.json`，升降級後補隊名。
- ESPN 只有門將／後衛／中場／前鋒大類（D/M/F）；細分位置來自舊後端，沒有就顯示大類，不要猜。
- 儲存：`lu.cur` 目前陣容、`lu.saved` 我的陣容；分享連結 `#l=`，讀進來一定過 `clean()`，畫面只用 textContent。
- 多人房間還沒做（要 Supabase，套 SQL 前先問使用者）。
- **挑戰模式**（2026-12-15 使用者定）：8000 萬買 11 人（五大聯賽任選、同隊最多 3 人），按「開賽」算陣容戰力＝每人戰力 × 位置合適度（`LU.judge`），送主榜 `lineup`（1～1100）。舊的自由排陣容保留（`lu.cur`），挑戰陣容存 `lu.ch`、最佳 `lu.best`。
- 戰力／身價：`node lineup/_dev/tools/power.mjs` 抓 ESPN 本季聯賽數據（先發、進球、助攻、零封＋球隊積分）→ `power.json`（只存原始數據）；公式在 `logic.js` 的 `power()`／`price()`，調公式不用重抓。名單更新後也要重跑。
- 國旗：`LU.flag(中文國名)`；新國籍要加進 `FLAG_ISO`。位置不合：圓圈外框黃（可客串）／紅（不合）。音效＋震動，右上角靜音（`lu.mute`）。
