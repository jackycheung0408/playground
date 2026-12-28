-- 拍照分析的每日上限（日本時間換日）。只能加一，不能歸零；到上限回 false。
create table if not exists public.pg_trip_ai (day date primary key, n int not null default 0);
alter table public.pg_trip_ai enable row level security;
revoke all on public.pg_trip_ai from anon, authenticated;
create or replace function public.pg_trip_ai_take() returns boolean
language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Tokyo')::date; k int;
begin
  insert into pg_trip_ai(day, n) values (d, 1)
  on conflict (day) do update set n = pg_trip_ai.n + 1 where pg_trip_ai.n < 1000
  returning n into k;
  return k is not null;
end $$;
revoke all on function public.pg_trip_ai_take() from public;
grant execute on function public.pg_trip_ai_take() to anon, authenticated;
