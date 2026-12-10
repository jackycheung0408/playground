# 五大聯賽排陣容
由私有 repo gas-futbolmanager（Apps Script 後端）的功能重做。
- `../logic.js` 純邏輯（陣型、合適度、自動排、連結編碼）；`../index.html` 介面；`../players.json` 名單（產生的，不要手改）。
- 更新名單：`node lineup/_dev/tools/refresh.mjs`（ESPN，免金鑰；資料不完整不會覆蓋）。中文隊名、國籍、細分位置、預設陣型在 `names.json`，升降級後補隊名。
- ESPN 只有門將／後衛／中場／前鋒大類（D/M/F）；細分位置來自舊後端，沒有就顯示大類，不要猜。
- 儲存：`lu.cur` 目前陣容、`lu.saved` 我的陣容；分享連結 `#l=`，讀進來一定過 `clean()`，畫面只用 textContent。
- 多人房間還沒做（要 Supabase，套 SQL 前先問使用者）。
