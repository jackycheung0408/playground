# 百萬大歌星（nextline）
網址 https://playgroundtw.com/nextline/

- `core.js`：純邏輯（LRC 解析、判分、難度挖空、練歌、闖關分組、音高、歌單分享檔）。`app.js`：畫面。測試 `node nextline/_dev/test.mjs`。
- repo 裡不放任何真實歌詞：歌詞由玩家匯入，只存在瀏覽器（`nl.songs`）。示範歌是自創的。
- 影片只用 YouTube 官方嵌入播放器。前奏猜歌會先藏住播放器畫面。
- 單人是 10 關闖關（`PRIZES`，第 5、8 關保底，答錯即結束；提示／三選一／再聽各一次）；雙人沿用整首接唱。
- 音準分只量「穩定度」，沒有原唱旋律可比。
- 排行榜只記在本機（`nl.board`）。要接 pg-board 得先問使用者再套 SQL。
