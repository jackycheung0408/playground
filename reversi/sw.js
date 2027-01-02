// 黑白棋：自己的檔案網路優先（離線用上次的）；排行榜不快取（離線邏輯在 ../pg-sw-core.js；排行榜（supabase）一律不快取）
const C="reversi-v7",SHELL=["../pg-top.js","./","index.html","core.js","app.js","worker.js","../pg-juice.js","../pg-font.js","pixel-icons.js","manifest.webmanifest","icon-192.png","icon-512.png"];
importScripts("../pg-sw-core.js");
