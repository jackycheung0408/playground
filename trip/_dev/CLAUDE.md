# 旅帖 `/trip/`（不上首頁、noindex）
- 每一群一份行程，互相看不到；不限國家。`trip-fuk27/` 是使用者自己用的舊頁，不要併過來。
- 登入＝名字＋4 位數密碼，手機記住；角色：管理員／可以改／只能看。誰都能建群。權限全在 `trip.sql` 的函式裡判斷，不要只靠網頁擋。
- `python3 trip/_dev/sql.py test` 回滾實測（不留資料）；`apply` 前一定先問使用者。
- 本機預覽 `node trip/_dev/dev.mjs` → http://localhost:8794/trip/（假資料庫）。
- 拍照分析還沒做；`tg_photo` 已備好每群每天 100 次。
