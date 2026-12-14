// 首頁留言通知信：前端送出留言後呼叫 { id }，這裡用 service role 讀 pg_feedback 那一列，
// 還沒寄過（mailed_at 為空）才用 Resend 寄給站長，寄完填 mailed_at。內容只來自資料表，呼叫者無法指定收件人或內文。
// 密鑰（Supabase → Edge Functions → Secrets）：RESEND_API_KEY、FEEDBACK_TO（收件信箱，不放 repo）。
import { createClient } from "npm:@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type" };
const KIND: Record<string, string> = { bug: "回報問題", wish: "許願新遊戲", other: "其他" };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const out = (o: unknown, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { ...cors, "Content-Type": "application/json" } });
  const key = Deno.env.get("RESEND_API_KEY"), to = Deno.env.get("FEEDBACK_TO");
  if (!key || !to) return out({ ok: false, error: "not configured" });
  const { id } = await req.json().catch(() => ({}));
  if (!Number.isInteger(id)) return out({ ok: false }, 400);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: r } = await db.from("pg_feedback").update({ mailed_at: new Date().toISOString() })
    .eq("id", id).is("mailed_at", null).select().maybeSingle();
  if (!r) return out({ ok: true, skipped: true });
  const html = `<p><b>${KIND[r.kind] ?? r.kind}</b>${r.game ? `・${esc(r.game)}` : ""}</p><p style="white-space:pre-wrap">${esc(r.body)}</p>` +
    `<p>聯絡：${r.contact ? esc(r.contact) : "（沒留）"}</p><p style="color:#888;font-size:12px">#${r.id}・${esc(r.ua ?? "")}</p>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "Playground 留言 <no-reply@playgroundtw.com>", to: [to], subject: `[Playground 留言] ${KIND[r.kind] ?? ""} #${r.id}`, html,
      ...(r.contact && /@/.test(r.contact) ? { reply_to: r.contact } : {}) }),
  });
  if (!res.ok) { await db.from("pg_feedback").update({ mailed_at: null }).eq("id", id); return out({ ok: false, error: "mail failed" }); }
  return out({ ok: true });
});
