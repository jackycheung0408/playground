// 買家貼購買連結 → 確認是付過款的訂單 → 登記成解鎖碼（之後走 cl_use，一碼 3 副）。
// 部署（要先問使用者）：verify_jwt 關閉。
import { orderId, paidOrder } from './check.mjs';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, apikey, authorization' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const id = orderId((await req.json().catch(() => ({}))).link);
  if (!id) return json({ code: null });
  // 網址自己組，不抓使用者給的網址
  const r = await fetch(`https://portaly.cc/playgroundtw/product/order/${id}`, { redirect: 'manual' });
  if (r.status !== 200 || !paidOrder(await r.text())) return json({ code: null });
  const code = id.toUpperCase();
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const w = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/cl_codes?on_conflict=code`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates' },
    body: JSON.stringify({ code }),
  });
  return w.ok ? json({ code }) : json({ error: 'db' }, 500);
});
