# 糖果高爾夫（golf）

> 正本在 playground repo 的 `golf/`；網址 https://playgroundtw.com/golf/

## 檔案
- `golf/index.html`：整個遊戲（Three.js r128 從 cdnjs 載入；音效用 WebAudio 合成）。
  - `<script id="core">`：遊戲核心 `GC`（9 洞關卡 `HOLES`、每日洞產生器 `genDaily`、2.5D 物理 `step`／`simShot`、繞牆距離 `distField`），**不能碰 DOM**，測試直接拿來跑。
  - 第二個 `<script>`：3D 畫面、鏡頭、拖曳擊球、選單、記分卡、排行榜。
- `golf/sw.js`：離線用。自己的檔案網路優先、three.js 和字型先用快取、排行榜不快取。改了快取清單才把 `C` 加 1。
- `golf/manifest.webmanifest`、圖示（`_dev/tools/make-icons.py` 產生）。
- `_dev/supabase/golf_daily.sql`：每日一洞排行榜（Supabase 專案 `gerqdagicybtyilihvvm`，與其他遊戲共用）。套用要先問使用者。
- 測試：`node golf/_dev/test.mjs`（push 前 hook 會跑，約 15 秒）：語法、RPC、PWA 檔案；機器人用三支桿實際打 9 洞（困難）和 10 天的每日洞；另測落水、出界、挖起桿飛越、側風吹偏、坡道滾落，都要在標準桿 +2 內打進、球不能穿牆、每日種子可重現。

## 玩法（使用者定案）
- 9 洞主線（原創關卡）＋每日一洞（台灣時間午夜換，種子 `hashStr('golf-'+台灣日期)`），每日比桿數，同桿比秒數；**可無限重打，只留最佳**。
- 操作：先選桿，按住任何地方往反方向拉，角色跟著後揮（幅度＝力道），放開＝下桿→擊球→送桿。↺ ↻ 轉鏡頭、⤢ 看全場、兩指轉／縮放。
- 三支桿（`CLUBS`）：推桿貼地滾、鐵桿低飛、挖起桿高拋；空中會被風吹（`KW`），飛過牆落在場外＝出界。落地會彈跳，沙坑吃球。
- 難度（使用者定案：簡單／普通／困難）：風 ×0／×1／×1.6（`WINDK`）；瞄準提示 簡單＝實際落點軌跡、普通＝不含風的飛行弧線、困難＝只有方向。每日一洞固定普通；九洞只有普通上主榜；九洞最佳分難度存。
- 果嶺（洞旁淺綠圓）速度快／中／慢（`GREEN`，每洞 `gs`）；坡度用地面等高色帶＋白色下坡箭頭顯示；風向在左上角＋發球台風向袋。
- 角色（使用者定案：預設＋可換）：小熊阿圓（預設）、小桃、糖糖機器人，存在 `golf.char`。
- 落水、出界罰 1 桿、球回原位；一洞最多 10 桿（`MAXSTROKE`，SQL `strokes between 1 and 10` 要一致）。
- 畫面：糖果色低多邊形（使用者選的）。

## 關卡格式（`HOLES` 和 `genDaily` 共用）
- `rects` 草地（矩形聯集，座標要是 0.25 的倍數）、`cut` 挖掉的擋塊、`segs` 斜牆、`zones` 斜坡（線性高度）、`hills` 小山丘、`tilts` 傾斜果嶺、`wind:[角度,風速]`、`gs` 果嶺速度、`sand`、`water`、`bumpers`、`portals`（單向）、`movers`：`gate`（風車門，週期開關）、`slider`（推牆）、`spinner`（旋轉門）。
- 改關卡或物理後一定要跑測試：機器人打不進或球穿牆會擋下來。

## 規則
- **雙榜**（2026-12-14）：九洞主線（普通難度）打完送 `PGBoard.submit('golf', 總桿×10000＋總秒數(≤9999), 元素, {strokes, sec, par})` 上主榜；簡單／困難不上榜。每日一洞送 `PGBoard.submitDaily('golf', 桿×10000＋秒, …)` 上小榜 `golf_d`。🏆 開 `PGBoard.open('golf')`。舊自畫榜與 `golf_submit／golf_board／golf_report` 已刪（`golf_daily.sql` 只剩歷史）。每洞秒數存 `golf.run.secs`。
- 暱稱、裝置用全站共用的 `pg.nick`／`pg.dev`（最多 12 字，第一次送分時問）。
- **自由模式**（2026-12-30）：`genFree(seed,第幾洞,狀況)` 沿用 `genDaily` 再加版型（S、W、J）、越後面越難；每洞先用 `GC.solver`（拆成每段 8ms，在背景算下一洞）確認標準桿 +2 內打得進才出題。每局抽一種狀況（`TWISTS`／`pickTwist`，約 1/4 平常日、不連兩局一樣）；狀況只改自由模式的洞（`bk` 彈性、`cupR` 洞口、`muK` 摩擦），今日挑戰的 `genDaily(seed)` 不給第二參數，結果一模一樣（測試用 20 天雜湊鎖住）。每洞分數 `freePts`（老鷹 6／小鳥 4／平 3／+1 2／+2 1／更多＝失手），失手 3 次結束，總分＝點數×10×狀況倍率（`freeScore`）。有自己的榜 `golf_f`（主榜是越少越好，不能混；`pg-board.js` 的 `GAMES.golf.free`，0 分不送），另存本機最佳 `golf.free`、上一局狀況 `golf.tw`。平衡表在 `_dev/twist.md`（`node golf/_dev/twist-sim.mjs 20`，約 6 分鐘）。
- localStorage：`golf.run`（主線進度）、`golf.free`、`golf.tw`、`golf.best`（各難度九洞最佳總桿）、`golf.diff`、`golf.char`、`golf.daily`（今天最佳）、`pg.nick`、`pg.dev`。
- 回覆用繁體中文，簡短。
- **手感優化**（2026-12-16）：接 `pg-juice.js`——自己的 `tone`／`noise` 遵守全站靜音 `PGJuice.muted`，擊球／進洞／落水加震動，提示字 `PGJuice.pop`，HUD 加靜音鈕，`PGBoard.pics.golf` 結算成品圖。
