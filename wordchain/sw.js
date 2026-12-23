// 詞語接龍：自己的檔案網路優先（離線用上次的）；字型先用快取；排行榜不快取（離線邏輯在 ../pg-sw-core.js；排行榜（supabase）一律不快取）
const C="wordchain-v5",SHELL=["./","index.html","words.js?v=4","../wordblock/words.js?v=3","core.js?v=4","app.js?v=4","pic.js?v=1","../pg-juice.js","manifest.webmanifest","icon-192.png","icon-512.png"];
importScripts("../pg-sw-core.js");
