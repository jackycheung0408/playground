# 姓名學（xingming）
網址 https://playgroundtw.com/xingming/ ，占卜類、不接排行榜。

## 檔案
- `data.js`：康熙筆劃表（產生物，不要手改；`python3 -I xingming/_dev/tools/build-strokes.py <Unihan 解壓資料夾>`）。來源 Unicode Unihan，Unicode License V3（授權聲明在檔頭，要保留）。涵蓋 U+3400–4DBF、U+4E00–9FFF。
- `core.js`：純計算——筆劃、五格、三才五行、分數。`text.js`：81 數與各格解讀（全部自創白話）。`app.js`：畫面與分享圖。
- `sw.js` 改了快取清單才把 `C` 加 1。圖示 `python3 xingming/_dev/tools/make-icons.py`。
- 測試：`node xingming/_dev/test.mjs`。

## 算法
- 筆劃＝康熙部首原形筆劃（氵4、艹6、辶7、左阝8、右阝7）＋ Unihan `kRSUnicode` 部首外筆劃。
- Unihan 照現代字形算，少數舊字形不同的字寫在 `build-strokes.py` 的 `FIX`（目前 戴、翼）。使用者回報錯字就加在這裡並加測試。
- 一到十照數值（姓名學慣例）。查不到回 null，畫面讓使用者自己填，不猜。任何字的筆劃使用者都能改。
- 五格：天＝單姓+1／複姓相加；人＝姓末字+名首字；地＝名兩字和／單名+1；外＝單姓雙名 名末+1、單姓單名 2、複姓 姓首+名末（單名用 1）；總＝全部相加。超過 81 減 80 循環。
- 分數＝人 30%、總 25%、地 20%、外 10%、三才 15%；天格不計。三才只看五行生剋，不抄任何網站的 125 組吉凶表。

## 規則
- **姓名只留在裝置**（`localStorage['xm.name']`）：不上傳、不進網址、不送統計。分享網址固定。
- 分享圖預設「姓＋○」，不放筆劃和五格數字（免得反推名字）；全名要使用者自己勾。
- 畫面成熟簡潔（不要 Q 版），保留「僅供娛樂」。
