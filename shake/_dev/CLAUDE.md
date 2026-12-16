# 珍奶搖搖杯（shake）

> 正本在 playground repo 的 `shake/`；網址 https://playgroundtw.com/shake/

## 檔案
- `shake/index.html`：整個遊戲（2D Canvas、WebAudio 合成音效）。
  - `<script id="core">`：規則核心（`Cup`、`makeOrder`、`motionVec`、`askMotion`、`swipeVec`），**不能碰 DOM**，測試直接拿來跑。
  - 第二個 `<script>`：畫面、操作、選單、結算。
- `shake/sw.js`：離線用；改快取清單才把 `C` 加 1。圖示由 `_dev/tools/make-icons.py` 產生。
- 測試：`node shake/_dev/test.mjs`。

## 玩法
- 一杯最多 30 秒，均勻度 96% 就完成（畫面顯示成 100%）。「連做 3 杯」越後面越滿、越容易溢。
- 力道 `E`＝搖晃量的平滑值；每 3.2～4.8 秒換一種力道（輕輕搖／穩穩搖／用力搖）。在綠區混得最快，超過 `limit()` 開始溢出（剛換力道的 0.8 秒不算）。
- 均勻度＝75% 茶奶濃度格子的均勻程度＋25% 珍珠脫離杯底的比例。
- 分數＝均勻 500＋力道 300＋速度 200－溢出×6。
- 每日訂單：種子 `hashStr('shake-'+台灣日期)`，可重玩，只存本機當日最佳。**沒有排行榜、不碰 Supabase**。

## 操作
- 搖手機：在點擊時呼叫 `DeviceMotionEvent.requestPermission`；拒絕、不支援、12 秒沒回應，或開始 2.5 秒收不到資料，都自動改手指滑。
- 力道換算：搖晃 13 m/s²＝1、滑動 900 px/秒＝1。**實機搖晃的手感還沒驗證**，太難或太簡單先調 `motionVec` 的 13。
- localStorage：`sk.settings`、`sk.daily`、`sk.best`。
- 回覆用繁體中文，簡短。
- 2026-12-16 優化：接 pg-juice（音效走 PGJuice.tone、靜音＝全站 pg.mute、震動走 PGJuice.buzz）、杯子結束晃動、結算分數／星星彈跳飄字、PGBoard.pics.shake 成品圖、拿掉自製分享鈕、連結改「← 回 Playground」。
