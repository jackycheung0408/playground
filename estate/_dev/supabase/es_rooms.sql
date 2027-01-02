-- 寶島地產王：連線房主的整局備份（房主手機沒紀錄時，用房號＋房主暱稱取回）。12 小時後失效。
-- 表不開放直接讀寫，只走下面三支函式。還原：drop function es_room_save, es_room_load, es_room_del; drop table es_rooms;
create table if not exists public.es_rooms (
  code text primary key check (code ~ '^[A-Z0-9]{4}$'),
  nick text not null,
  data text not null check (octet_length(data) <= 32768),
  at timestamptz not null default now()
);
alter table public.es_rooms enable row level security;
revoke all on public.es_rooms from anon, authenticated;

create or replace function public.es_room_save(p_code text, p_nick text, p_data text) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from es_rooms where at < now() - interval '12 hours';
  if not exists (select 1 from es_rooms where code = p_code) and (select count(*) from es_rooms) >= 2000 then return; end if;
  insert into es_rooms(code, nick, data) values (p_code, left(p_nick, 12), p_data)
  on conflict (code) do update set nick = excluded.nick, data = excluded.data, at = now();
end $$;

create or replace function public.es_room_load(p_code text, p_nick text) returns text
language sql security definer set search_path = public as $$
  select data from es_rooms where code = p_code and nick = left(p_nick, 12) and at > now() - interval '12 hours';
$$;

create or replace function public.es_room_del(p_code text, p_nick text) returns void
language sql security definer set search_path = public as $$
  delete from es_rooms where code = p_code and nick = left(p_nick, 12);
$$;

grant execute on function public.es_room_save(text, text, text), public.es_room_load(text, text), public.es_room_del(text, text) to anon, authenticated;
