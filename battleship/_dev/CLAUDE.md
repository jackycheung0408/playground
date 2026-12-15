# 戰艦對決（battleship）
網址 https://playgroundtw.com/battleship/

## 檔案
- `core.js`：規則與 AI（瀏覽器 `BS`／node 共用）。8×8、艦隊 4/3/3/2（可相鄰）。`fire`／`radar`／`heat`（機率熱圖）／`aiMove`／`simulate`。
- `index.html`：畫面、布陣、單人、線上。`sw.js` 改快取清單才把 `C` 加 1。圖示 `python3 battleship/_dev/tools/make-icons.py`。
- 測試：`node battleship/_dev/test.mjs`（規則、特殊彈、熱圖、AI 強度：困難約 23 手、簡單約 40 手）。

## 玩法（使用者 2026-12-14 定：8×8 四艘、技能點數制、命中再開一砲）
- 打中可再開一砲；每命中一格 +1 能量（上限 5）。十字彈 3 點（5 格）、雷達 2 點（3×3 還沒打到的船格數，不換手）、魚雷 4 點（2026-12-15 加：選一列從左往右跑，沿路格子都揭開，撞到第一個沒打過的船格就爆、停）。AI 不用魚雷。
- AI：簡單＝亂打＋打中後 85% 找隔壁；困難＝熱圖（剩下的船所有擺法，蓋到命中格 ×40^n、雷達 0 區排除），能量夠且十字範圍熱度 >2.4 倍就發十字彈。AI 不用雷達。
- 排行榜 pg-board `battleship`：只記**打贏困難 AI** 的局，分數＝手數（普通砲／十字彈／雷達各 1），越少越好，5~99。
- 線上：Supabase Realtime 頻道 `bs:<4 碼房號>`，不用資料表。兩人點對點，各自只知道自己的船；進攻方送 `fire{seq}`，防守方算完回 `res`／`rres`，2.5 秒沒回就重送，防守方依 seq 去重。第 g 局偶數房主先攻。重新整理會斷線（不保存對局）。
- 手感接 `pg-juice.js`；結算有戰報圖（`battlePic`，雙方盤面＋手數＋命中率＋最長連中），設 `PGBoard.pics.battleship`。交戰畫面我方小盤放在砲台左邊，敵盤寬 `min(100%, 100dvh-336px)`，375×667／320×568 都不用捲。
- localStorage：`bs.fleet`（上次艦隊）、`bs.stats`。
