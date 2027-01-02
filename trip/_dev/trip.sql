-- 旅帖：每一群人一份行程，互相看不到。全部走函式，表本身誰都不能直接讀寫。
create table if not exists public.tg_group (
  id text primary key,
  key_edit text not null,               -- 邀請碼：可以改
  key_view text not null,               -- 邀請碼：只能看
  ver int not null default 0,
  data jsonb not null,
  ai_day date, ai_n int not null default 0,   -- 這一群今天拍了幾次
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.tg_member (
  id uuid primary key default gen_random_uuid(),
  gid text not null references public.tg_group(id) on delete cascade,
  name text not null,
  pin text,                             -- bcrypt；null＝管理員重設過，下次登入設新的
  role text not null check (role in ('admin','edit','view')),
  fails int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  unique (gid, name)
);
create table if not exists public.tg_session (
  hash text primary key,                -- 只存雜湊，資料庫外流也不能拿來登入
  mid uuid not null references public.tg_member(id) on delete cascade,
  once_until timestamptz,               -- 有值＝帶去桌面 App 的一次性通行證
  seen_at timestamptz not null default now()
);
create index if not exists tg_session_mid on public.tg_session(mid);
alter table public.tg_group enable row level security;
alter table public.tg_member enable row level security;
alter table public.tg_session enable row level security;
revoke all on public.tg_group, public.tg_member, public.tg_session from anon, authenticated;

create or replace function public.tg_rand(n int) returns text language sql volatile set search_path = public, extensions as $$
  select encode(gen_random_bytes(n), 'hex') $$;
create or replace function public.tg_hash(t text) returns text language sql immutable set search_path = public as $$
  select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;
create or replace function public.tg_ok(d jsonb) returns boolean language sql immutable as $$
  select jsonb_typeof(d) = 'object' and octet_length(d::text) <= 100000 and jsonb_typeof(d->'items') = 'array'
     and jsonb_typeof(d->'todo') = 'array' and jsonb_typeof(d->'info') = 'array' $$;
create or replace function public.tg_who(t text) returns public.tg_member language sql stable security definer set search_path = public as $$
  select m.* from tg_session s join tg_member m on m.id = s.mid where s.hash = tg_hash(t) and s.once_until is null $$;
create or replace function public.tg_issue(p_mid uuid, p_once timestamptz) returns text
language plpgsql security definer set search_path = public as $$
declare t text := tg_rand(24);
begin insert into tg_session(hash, mid, once_until) values (tg_hash(t), p_mid, p_once); return t; end $$;

create or replace function public.tg_get(p_t text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m tg_member := tg_who(p_t); g tg_group;
begin
  if m.id is null then return jsonb_build_object('err', 'auth'); end if;
  update tg_session set seen_at = now() where hash = tg_hash(p_t) and seen_at < now() - interval '1 day';
  select * into g from tg_group where id = m.gid;
  return jsonb_build_object('g', g.id, 'ver', g.ver, 'data', g.data, 'me', m.name, 'mid', m.id, 'role', m.role)
    || case when m.role = 'admin' then jsonb_build_object('key_edit', g.key_edit, 'key_view', g.key_view, 'members',
         (select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'role', x.role, 'reset', x.pin is null) order by x.created_at) from tg_member x where x.gid = g.id)) else '{}' end;
end $$;

create or replace function public.tg_create(p_data jsonb, p_who text, p_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare gid text := tg_rand(8); mid uuid; t text; w text := btrim(p_who);
begin
  if not coalesce(tg_ok(p_data), false) or coalesce(w, '') = '' or char_length(w) > 12 or p_pin !~ '^\d{4}$' then return jsonb_build_object('err', 'bad'); end if;
  if (select count(*) from tg_group where created_at > now() - interval '1 day') >= 200 then return jsonb_build_object('err', 'full'); end if;
  insert into tg_group(id, key_edit, key_view, data) values (gid, tg_rand(8), tg_rand(8), p_data);
  insert into tg_member(gid, name, pin, role) values (gid, w, crypt(p_pin, gen_salt('bf')), 'admin') returning id into mid;
  t := tg_issue(mid, null);
  return tg_get(t) || jsonb_build_object('t', t);
end $$;

-- 名字已經有：比對密碼。還沒有：要有邀請碼，而且 p_new 為真才建立。
create or replace function public.tg_login(p_g text, p_key text, p_who text, p_pin text, p_new boolean) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare g tg_group; m tg_member; r text; t text; w text := btrim(p_who);
begin
  if coalesce(w, '') = '' or char_length(w) > 12 or p_pin is null or p_pin !~ '^\d{4}$' then return jsonb_build_object('err', 'bad'); end if;
  select * into g from tg_group where id = p_g;
  if g.id is null then return jsonb_build_object('err', 'group'); end if;
  r := case p_key when g.key_edit then 'edit' when g.key_view then 'view' end;
  select * into m from tg_member where gid = g.id and name = w for update;
  if m.id is null then
    if r is null then return jsonb_build_object('err', 'pin'); end if;
    if not coalesce(p_new, false) then return jsonb_build_object('err', 'new'); end if;
    if (select count(*) from tg_member where gid = g.id) >= 50 then return jsonb_build_object('err', 'full'); end if;
    insert into tg_member(gid, name, pin, role) values (g.id, w, crypt(p_pin, gen_salt('bf')), r)
      on conflict do nothing returning * into m;
    if m.id is null then return jsonb_build_object('err', 'pin'); end if;
  elsif m.locked_until > now() then return jsonb_build_object('err', 'lock');
  elsif m.pin is null then
    if r is null then return jsonb_build_object('err', 'invite'); end if;
    update tg_member set pin = crypt(p_pin, gen_salt('bf')), fails = 0, locked_until = null where id = m.id;
  elsif crypt(p_pin, m.pin) <> m.pin then
    update tg_member set fails = case when fails >= 4 then 0 else fails + 1 end,
      locked_until = case when fails >= 4 then now() + interval '15 minutes' end where id = m.id;
    return jsonb_build_object('err', case when m.fails >= 4 then 'lock' else 'pin' end);
  else update tg_member set fails = 0, locked_until = null where id = m.id;
  end if;
  t := tg_issue(m.id, null);
  return tg_get(t) || jsonb_build_object('t', t);
end $$;

-- 版本對不上就不寫，回傳目前內容讓前端重套自己的修改
create or replace function public.tg_put(p_t text, p_ver int, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m tg_member := tg_who(p_t); done int;
begin
  if m.id is null then return jsonb_build_object('err', 'auth'); end if;
  if m.role = 'view' then return jsonb_build_object('err', 'view'); end if;
  if not coalesce(tg_ok(p_data), false) then return jsonb_build_object('err', 'bad'); end if;
  update tg_group set data = p_data, ver = ver + 1, updated_at = now() where id = m.gid and ver = p_ver;
  get diagnostics done = row_count;
  return tg_get(p_t) || jsonb_build_object('ok', done = 1);
end $$;

-- 管理員：改權限、重設密碼（那個人的手機全部登出）、移除、換邀請連結
create or replace function public.tg_admin(p_t text, p_op text, p_id uuid, p_val text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m tg_member := tg_who(p_t); x tg_member;
begin
  if m.id is null then return jsonb_build_object('err', 'auth'); end if;
  if m.role <> 'admin' then return jsonb_build_object('err', 'view'); end if;
  perform 1 from tg_group where id = m.gid for update;
  if p_op = 'keys' then update tg_group set key_edit = tg_rand(8), key_view = tg_rand(8) where id = m.gid; return tg_get(p_t); end if;
  select * into x from tg_member where id = p_id and gid = m.gid;
  if x.id is null then return jsonb_build_object('err', 'bad'); end if;
  if x.role = 'admin' and (p_op = 'del' or p_op = 'role' and p_val <> 'admin')
     and (select count(*) from tg_member where gid = m.gid and role = 'admin') < 2 then return jsonb_build_object('err', 'last'); end if;
  if p_op = 'role' and p_val in ('admin','edit','view') then update tg_member set role = p_val where id = x.id;
  elsif p_op = 'reset' and x.id <> m.id then update tg_member set pin = null, fails = 0, locked_until = null where id = x.id; delete from tg_session where mid = x.id;
  elsif p_op = 'del' then delete from tg_member where id = x.id;
  else return jsonb_build_object('err', 'bad'); end if;
  return tg_get(p_t);
end $$;

-- 帶去桌面 App 的一次性通行證：一小時內用一次
create or replace function public.tg_pass(p_t text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m tg_member := tg_who(p_t);
begin
  if m.id is null then return jsonb_build_object('err', 'auth'); end if;
  delete from tg_session where mid = m.id and once_until is not null;
  return jsonb_build_object('p', tg_issue(m.id, now() + interval '1 hour'));
end $$;
create or replace function public.tg_use(p_p text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v uuid; t text;
begin
  delete from tg_session where hash = tg_hash(p_p) and once_until > now() returning mid into v;
  if v is null then return jsonb_build_object('err', 'auth'); end if;
  t := tg_issue(v, null); return tg_get(t) || jsonb_build_object('t', t);
end $$;
-- 拍照分析：每群每天 100 次 AI 呼叫（UTC 換日），所有群合計每天 1000 次；和福岡頁的 pg_trip_ai_take 分開算
create or replace function public.tg_photo(p_t text) returns boolean
language plpgsql security definer set search_path = public as $$
declare m tg_member := tg_who(p_t); k int;
begin
  if m.id is null then return false; end if;
  if (select coalesce(sum(ai_n), 0) from tg_group where ai_day = current_date) >= 1000 then return false; end if;
  update tg_group set ai_n = case when ai_day = current_date then ai_n + 1 else 1 end, ai_day = current_date
    where id = m.gid and (ai_day is distinct from current_date or ai_n < 100) returning ai_n into k;
  return k is not null;
end $$;
create or replace function public.tg_out(p_t text) returns void language sql security definer set search_path = public as $$
  delete from tg_session where hash = tg_hash(p_t) $$;

revoke all on function public.tg_rand(int), public.tg_hash(text), public.tg_ok(jsonb), public.tg_who(text), public.tg_issue(uuid, timestamptz),
  public.tg_get(text), public.tg_create(jsonb, text, text), public.tg_login(text, text, text, text, boolean), public.tg_put(text, int, jsonb),
  public.tg_admin(text, text, uuid, text), public.tg_pass(text), public.tg_use(text), public.tg_out(text), public.tg_photo(text) from public, anon, authenticated;
grant execute on function public.tg_get(text), public.tg_create(jsonb, text, text), public.tg_login(text, text, text, text, boolean), public.tg_put(text, int, jsonb),
  public.tg_admin(text, text, uuid, text), public.tg_pass(text), public.tg_use(text), public.tg_out(text), public.tg_photo(text) to anon, authenticated;
