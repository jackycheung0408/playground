-- 人生模擬器：追思館（lives）加固（從足球 repo 的 leaderboard.sql 拆出；has_bad_words 兩邊都有，create or replace 可重複執行）

-- ── 共用：髒話過濾 ──
create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;


-- ── 追思館（lives）加固：長度上限、髒話、全站頻率 ──
alter table public.lives drop constraint if exists lives_len;
alter table public.lives add constraint lives_len check (char_length(name) <= 30 and char_length(coalesce(words,'')) <= 300 and char_length(coalesce(country,'')) <= 20) not valid;
create or replace function public.lives_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if has_bad_words(new.name) or has_bad_words(new.words) then raise exception 'bad words'; end if;
  if (select count(*) from lives where created_at > now() - interval '1 minute') >= 20 then raise exception 'busy'; end if;
  new.created_at := now(); new.candles := 0;
  return new;
end $$;
drop trigger if exists lives_guard on public.lives;
create trigger lives_guard before insert on public.lives for each row execute function public.lives_guard();
