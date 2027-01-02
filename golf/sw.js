// 糖果高爾夫：自己的檔案網路優先（離線用上次的）；three.js 與字型先用快取；排行榜（supabase）一律不快取（離線邏輯在 ../pg-sw-core.js）
const C="golf-v5",SHELL=["../pg-top.js","./","index.html","pixel-icons.js","manifest.webmanifest","icon-192.png","icon-512.png","https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"];
const PGSW_HOSTS=/cdnjs\.cloudflare\.com/;
importScripts("../pg-sw-core.js");
