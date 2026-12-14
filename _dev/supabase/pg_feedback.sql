-- 首頁頁尾「留言」：存留言＋防洗版（每個玩家每小時 3 則、5–500 字）。
-- 寄通知信由 Edge Function feedback-mail 負責（functions/feedback-mail），它用 service role 讀這張表、寄完填 mailed_at。
-- 套用要先問使用者。回滾：drop function public.pg_feedback(text,text,text,text,text,text); drop table public.pg_feedback;
create table if not exists public.pg_feedback (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  who text not null,                       -- pg_me(裝置)：有登入是帳號 id，否則裝置編號
  kind text not null check (kind in ('bug','wish','other')),
  game text,
  body text not null check (char_length(body) between 5 and 500),
  contact text check (contact is null or char_length(contact) <= 100),
  ua text,
  mailed_at timestamptz);
create index if not exists pg_feedback_who on public.pg_feedback(who, at);
alter table public.pg_feedback enable row level security;
revoke all on public.pg_feedback from anon, authenticated;

create or replace function public.pg_feedback(p_kind text, p_game text, p_body text, p_contact text, p_ua text, p_device text)
returns json language plpgsql security definer set search_path = public as $$
declare w text; b text := btrim(coalesce(p_body,'')); i bigint;
begin
  p_device := pg_me(p_device);
  w := coalesce(nullif(p_device,''), 'anon');
  if char_length(b) < 5 or char_length(b) > 500 then return json_build_object('ok',false,'error','內容要 5 到 500 個字'); end if;
  if p_kind not in ('bug','wish','other') then p_kind := 'other'; end if;
  if (select count(*) from pg_feedback where who = w and at > now() - interval '1 hour') >= 3 then
    return json_build_object('ok',false,'error','一小時最多留 3 則，晚點再來'); end if;
  insert into pg_feedback(who, kind, game, body, contact, ua)
  values (w, p_kind, nullif(left(coalesce(p_game,''),40),''), b, nullif(left(btrim(coalesce(p_contact,'')),100),''), left(p_ua,300))
  returning id into i;
  return json_build_object('ok',true,'id',i);
end $$;
revoke all on function public.pg_feedback(text,text,text,text,text,text) from public;
grant execute on function public.pg_feedback(text,text,text,text,text,text) to anon, authenticated;
