-- 遊玩統計加固（2026-12-01）：同一個來源每天、每個遊戲、每種事件最多記 30 次，超過默默不記（不報錯）。
-- 來源只存「IP＋日期」的雜湊，不存 IP；抓不到 IP 時不限制（寧可放行，也不要讓全站共用一個額度）。
-- 取代 plays.sql 裡的 play_hit（人生與足球員共用）；重跑 plays.sql 會把加固蓋掉，之後請先跑 plays.sql 再跑這個檔。
create table if not exists public.plays_src (
  day date not null,
  h text not null,
  game text not null,
  kind text not null,
  n int not null default 0,
  primary key (day, h, game, kind)
);
alter table public.plays_src enable row level security;
revoke all on public.plays_src from anon, authenticated;

create or replace function public.play_hit(g text, k text) returns void
language plpgsql security definer set search_path = public as $$
declare
  hd json;
  ip text;
  hh text;
  dd date := (now() at time zone 'Asia/Taipei')::date;
  c int := 0;
begin
  if g not in ('life','football') or k not in ('start','finish') then return; end if;
  begin hd := current_setting('request.headers', true)::json; exception when others then hd := null; end;
  ip := trim(split_part(coalesce(hd->>'cf-connecting-ip', hd->>'x-forwarded-for', ''), ',', 1));
  if ip <> '' then
    hh := md5(ip || '|' || dd::text || '|plays-v1');
    insert into public.plays_src(day, h, game, kind, n) values (dd, hh, g, k, 1)
      on conflict (day, h, game, kind) do update set n = public.plays_src.n + 1
      returning n into c;
    if random() < 0.01 then delete from public.plays_src where day < dd - 2; end if;
    if c > 30 then return; end if;
  end if;
  insert into public.plays(game, kind, n) values (g, k, 1)
    on conflict (day, game, kind) do update set n = public.plays.n + 1;
end $$;

revoke all on function public.play_hit(text, text) from public;
grant execute on function public.play_hit(text, text) to anon, authenticated;
