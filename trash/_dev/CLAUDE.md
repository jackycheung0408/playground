# 追垃圾車（trash）

> 網址 https://playgroundtw.com/trash/

## 檔案
- `core.js`：規則核心（`Alley` 巷子、`Game` 規則），**不能碰 DOM**，測試直接跑它。
- `index.html`：畫面（2D Canvas 俯視平面、剪紙風）、操作、音效、選單。
- `sw.js`：改快取清單才把 `C` 加 1。圖示：`python3 trash/_dev/tools/make-icons.py`。
- 測試：`node trash/_dev/test.mjs`（含自動玩家，會印難度數字）。

## 玩法（使用者定案）
- 90 秒一局，左右滑換道、上滑跳。機車、曬衣架只能閃；水溝只能跳；野狗閃或跳都行。
- 手上最多 3 袋，路上可撿；撞到會慢 1.4 秒、掉一袋。離車超過 28 公尺＝追丟，結束。
- 離車 8 公尺內自動衝刺到車尾，左／上／右滑丟進三個桶；每次追上桶子位置會換。
- 丟對 100＋25×(追上次數−1)，丟錯 −50，兩袋以上全對再加 50×袋數。車越開越快。
- 每日挑戰：種子 `hashStr('trash-'+台灣日期)`。只存本機，不做排行榜、不碰 Supabase。

## 改的時候要守住
- 巷子只由種子和距離決定，不能用時間。
- **任何時刻都有路**：障礙等垃圾車開過才跑出來（`row.on`），那一刻離玩家太近就不出來；丟垃圾時路是空的。
- 音樂是自編旋律，不要換成《少女的祈禱》《給愛麗絲》或任何現成曲。
- 不要做成跟 `scooter/` 一樣的背後 3D 視角。
- localStorage：`tr.settings`、`tr.best`、`tr.daily`。

## 手感（2026-12-16）
音效／震動走 `pg-juice.js`，靜音＝全站 `pg.mute`（舊 `tr.settings.snd=false` 搬一次）；音樂仍是自己的 AudioContext 但看 `PGJuice.muted`。結算用共用分享鈕＋`PGBoard.pics.trash`；排行榜框要錨在 `<table>` 不是 `<tbody>`（不然會塞進表格裡把按鈕擠出畫面）。
