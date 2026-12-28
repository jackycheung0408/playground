-- 福岡行程頁的即時同步。一列一趟旅行；只能讀寫已存在的列，不能新增。有網址就能改（使用者 2026-12-28 定）。
create table if not exists public.pg_trip (
  id text primary key,
  ver int not null default 0,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.pg_trip enable row level security;
revoke all on public.pg_trip from anon, authenticated;
insert into public.pg_trip(id) values ('fuk27') on conflict do nothing;

create or replace function public.pg_trip_get(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('ver', ver, 'data', data) from pg_trip where id = p_id
$$;

-- 版本對不上就不寫，回傳目前內容讓前端重套自己的修改
create or replace function public.pg_trip_put(p_id text, p_ver int, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare done int;
begin
  if jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 30000 then raise exception 'bad data'; end if;
  update pg_trip set data = p_data, ver = ver + 1, updated_at = now() where id = p_id and ver = p_ver;
  get diagnostics done = row_count;
  return pg_trip_get(p_id) || jsonb_build_object('ok', done = 1);
end $$;

revoke all on function public.pg_trip_get(text), public.pg_trip_put(text, int, jsonb) from public;
grant execute on function public.pg_trip_get(text), public.pg_trip_put(text, int, jsonb) to anon, authenticated;
