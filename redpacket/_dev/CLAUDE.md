# 搶紅包（redpacket）
網址 https://jackycheung0408.github.io/playground/redpacket/

## 玩法（使用者 2026-12-13 定：滑過就搶、只有 60 秒無盡）
- 紅包從下方拋上來，手指劃過就搶到；1.2 秒內連搶有加成（每連 +10%，最多 ×2）。
- 長輩問話泡泡（台詞在 `core.js` 的 `ASKS`，自創）：劃到會被問住 1 秒、不能搶、連搶歸零。
- 60 秒，分數＝搶到的遊戲幣（不涉真錢）。每局隨機。

## 檔案
- `core.js`：純規則（生成、拋物線、滑動判定、計分），種子亂數，測試直接跑。
- `app.js`：canvas、滑動、音效震動、`rp.best`、結算時 `PGBoard.submit('redpacket', 分數, #oSub)`。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示：`python3 redpacket/_dev/tools/make-icons.py`；封面 `covers/redpacket.webp` 是實際遊玩截圖。
- 測試：`node redpacket/_dev/test.mjs`（機器人平均約 3.5 萬、最高 < 上限 40 萬）。
- 排行榜：pg_games `('redpacket', 0, 400000, false, 10)`。
