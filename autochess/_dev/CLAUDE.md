# 廟會自走棋（autochess）
網址 https://playgroundtw.com/autochess/

## 檔案
- `core.js`：全部規則（Node／頁面共用，確定性）。
  - 角色 `U`（18 隻，1–5 費）：每隻一個種族（炸物 fry／甜品 sweet／陣頭 temple）＋一個職業（守攤 guard／飛鏢 shooter／喊聲 mage）。基礎數值由職業模板 `CLS` × 費用算出；技能 `SK`（nuke／aoe／volley／stun／slam／shield／heal／healall／rally），說明由 `skDesc` 自動生成。
  - 羈絆 `TR`：不同角色 2／4／6 隻生效。炸物加攻、甜品回血、陣頭全隊開場護盾、守攤護甲、飛鏢攻速、喊聲開場氣＋技能倍率。
  - 經濟：每回合 5＋利息（每 10 一枚，最多 5）＋連勝／連敗（2/3/5 場 → 1/2/3）＋勝 1；刷新 2、買經驗 4（+4 經驗，每回合自動 +2，`XPN` 升級表）；等級＝人口，`ODDS` 是各等級商店機率。板凳 8 格，三隻同星自動合成（板凳滿但能湊三也能買）。
  - AI 對手 `aiBoard(seed, round)`：只看種子＋回合（跟玩家操作無關，所以今日挑戰大家打同一批），隻數、費用、星級隨回合長，第 20 回合後數值每回合再 +8%，所以無盡一定會結束。
  - 戰鬥 `battle`／`step`（1 tick＝0.1 秒，6×5 格，上 3 排敵人）／`finish`（輸了扣 2＋回合/4＋敵方存活星數，平手減半）。
  - 分數 `score`＝撐過回合×100＋勝場（上限 99）。
- `app.js`：畫面。存檔 `autochess.save`（只在備戰時存；對戰中離開＝回來重打同一場），戰績 `autochess.stats`。`?cover` 開封面用的對戰畫面。
- 圖示：`python3 autochess/_dev/tools/make-icons.py`。封面：無頭 Chrome 開一個 375 寬 iframe 載 `index.html?cover`，截圖裁 360×360 存 `covers/autochess.webp`。
- `sw.js` 改了快取清單才把 `C` 加 1。
- 測試：`node autochess/_dev/test.mjs`（內容量、合成、人口、確定性、AI 隨回合變強、兩種機器人各 40 局：會經營的要撐比較久，平均 ≥12 回合、最多 <80）。

## 排行榜（2026-12-15）
- 主榜 `autochess`：自由模式（每局隨機）。pg_games 列 `('autochess', 100, 99999, false, 30)`（待主 session 套用）。
- 今日挑戰（種子 `daily-日期`，全站同一組商店與對手）：`PGBoard.submitDaily` 上 `autochess_d`，只有當天開的局才送。pg_games 列 `('autochess_d', 100, 99999, false, 30)`（待套用）。

## 手感／MVP／成品圖（2026-12-15）
- 接 `../pg-juice.js`：買（coin＋飄 −費）、合成升星（win＋金光 `.lvup`）、擺放、刷新、升級、開打鼓聲、技能／擊倒音（跳過時不響）、輸了晃棋盤。靜音鈕放在資訊列右側。
- 每回合結算顯示 MVP（`core.js` 的 `hit` 記 `s.dmg` 輸出，不影響結果）。
- 結束時 `drawPic` 畫最終陣容 1080×1350 成品圖，掛 `PGBoard.pics.autochess` →「曬成品圖」。
