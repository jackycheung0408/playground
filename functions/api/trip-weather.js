// 福岡行程頁的天氣：由 Cloudflare 伺服器抓日本氣象廳（福岡縣），5 分鐘內共用同一份；氣象廳讀不到就給上次成功的那份。
const SRC = 'https://www.jma.go.jp/bosai/forecast/data/forecast/400000.json';
const good = d => Array.isArray(d) && !!d[0]?.reportDatetime && Array.isArray(d[0].timeSeries);
const send = (text, from) => new Response(text, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-from': from } });
export async function onRequestGet({ request, waitUntil }) {
  const key = new Request(new URL('/api/trip-weather?saved=1', request.url)), box = caches.default;
  try {
    const r = await fetch(SRC, { cf: { cacheTtl: 300, cacheEverything: true }, signal: AbortSignal.timeout(6000) }), text = await r.text();
    if (!r.ok || !good(JSON.parse(text))) throw 0;
    waitUntil(box.put(key, new Response(text, { headers: { 'cache-control': 'public, max-age=172800' } })));
    return send(text, 'jma');
  } catch (e) {
    const old = await box.match(key);
    return old ? send(await old.text(), 'saved') : new Response('{"error":"jma"}', { status: 502, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
}
