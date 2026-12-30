# 街頭小英雄（brawl）
小朋友齊打交（LF2）那種街頭亂鬥的原創版：角色、名字、招式名、圖、聲音都自己做。對照表與來源在 `_dev/parity.md`，改數值先看那份。
- `core.js`（`BR`）：規則，每秒 30 格（`step(S)` 一次一格），不碰畫面。角色 `CH`（4 英雄＋山賊、弓手、大頭目）、一般攻擊 `ATK`、狀態機 `act()`、電腦 `ai()`（玩家機器人也用它）。輸入一律是 `{l r u d, A J D, aH jH dH, run runH, sk}`，用 `press(f, 鍵, 按下?)` 設。
- `art.js`（`BRArt`）：人物（造型 `LOOK`、骨架姿勢 `pose()`、補間 `ease()`）和五種場景（三層圖磚，畫到離屏畫布）。**手肘 a2 ≥ 0、膝蓋 a2 ≤ 0**，寫反人就會很怪（第一版的錯）。
- 操作輔助只給玩家（core.js 的 `human()`）：`aim()` 自動轉向＋滑近、按住攻連打、推到底自動跑、推方向＋防＝翻滾、招式自動瞄準。電腦和測試機器人不套用，所以真人會比機器人測的簡單。
- 規則每秒 30 格，畫面用 `ox／oy／oz` 補間到螢幕更新率，不要直接畫 `f.x`（會頓）。
- `app.js`：上方藍色面板、手機搖桿／攻跳防／招式鈕、鍵盤、開始畫面的選角和對戰人數（存 `brawl.hero`、`brawl.vs`）。
- 頁面由 `python3 _dev/tools/new_game.py _dev/tools/specs/brawl.json --page` 產生。圖示 `window.__icon`，封面 `_dev/covers/brawl.js`。
- 自由模式分數越高越好，排行榜 `brawl`；對戰不上榜（score null）。
- 測試：`node brawl/_dev/test.mjs`（含機器人：新手中位約到第 2-5 波、熟手約第 3-2 波，都會輸；不到 1 秒）。
