// 夜市撈撈樂：自己的檔案網路優先（離線用上次的）；字型先用快取；排行榜（supabase）一律不快取（離線邏輯在 ../pg-sw-core.js）
const C="goldfish-v5",SHELL=["../pg-top.js","./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","pixel-icons.js"];
importScripts("../pg-sw-core.js");
