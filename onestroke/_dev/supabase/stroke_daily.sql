-- 一筆畫台灣：每日排行榜（可重複執行；比的是今日三關總秒數，越少越好）
-- 前端只能呼叫 3 個函式；每台裝置每天一列只留最快；日期用台灣時間；限制頻率；擋髒話；3 人檢舉自動隱藏。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

create table if not exists public.stroke_daily (
  id bigint generated always as identity primary key,
  day date not null,
  device text not null check (char_length(device) between 8 and 40),
  name text not null check (char_length(name) between 1 and 12),
  -- 三關共約 110 格，人手最快一格約 0.05 秒 → 下限 5 秒；上限 1 小時
  ms int not null check (ms between 5000 and 3600000),
  reports int not null default 0,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (day, device)
);
create index if not exists stroke_daily_rank on public.stroke_daily (day, ms asc) where not hidden;

create table if not exists public.stroke_reports (
  row_id bigint not null references public.stroke_daily(id) on delete cascade,
  device text not null check (char_length(device) between 8 and 40),
  created_at timestamptz not null default now(),
  primary key (row_id, device)
);

alter table public.stroke_daily enable row level security;
alter table public.stroke_reports enable row level security;
revoke all on public.stroke_daily, public.stroke_reports from anon, authenticated;

create or replace function public.stroke_today() returns date language sql stable as $$
  select (now() at time zone 'Asia/Taipei')::date
$$;

create or replace function public.stroke_submit(p_device text, p_name text, p_ms int)
returns text language plpgsql security definer set search_path = public as $$
declare d date := stroke_today(); old stroke_daily;
begin
  p_name := btrim(coalesce(p_name,''));
  if p_name = '' or char_length(p_name) > 12 then raise exception 'bad name'; end if;
  if has_bad_words(p_name) then raise exception 'bad words'; end if;
  if (select count(*) from stroke_daily where updated_at > now() - interval '1 minute') >= 60 then raise exception 'busy'; end if;
  select * into old from stroke_daily where day = d and device = p_device;
  if found then
    if old.updated_at > now() - interval '10 seconds' then raise exception 'too fast'; end if;
    if p_ms < old.ms then
      update stroke_daily set name=p_name, ms=p_ms, updated_at=now() where id = old.id;
      return 'best';
    end if;
    update stroke_daily set name=p_name where id = old.id and name <> p_name;
    return 'kept';
  end if;
  insert into stroke_daily(day, device, name, ms) values (d, p_device, p_name, p_ms);
  return 'best';
end $$;

create or replace function public.stroke_board(p_device text) returns json language sql stable security definer set search_path = public as $$
  with t as (
    select id, name, ms, device = p_device as me,
           rank() over (order by ms asc, updated_at asc) as rk
    from stroke_daily where day = stroke_today() and not hidden
  )
  select json_build_object(
    'day', stroke_today(),
    'top', coalesce((select json_agg(x order by x.rk) from (select id, name, ms, me, rk from t where rk <= 30) x), '[]'::json),
    'mine', (select row_to_json(x) from (select id, name, ms, me, rk from t where me) x),
    'total', (select count(*) from t),
    'yesterday', (select row_to_json(x) from (select name, ms from stroke_daily where day = stroke_today() - 1 and not hidden order by ms asc, updated_at asc limit 1) x)
  )
$$;

create or replace function public.stroke_report(p_id bigint, p_device text) returns void language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into stroke_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update stroke_daily set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.stroke_submit(text,text,int), public.stroke_board(text), public.stroke_report(bigint,text) from public;
grant execute on function public.stroke_submit(text,text,int), public.stroke_board(text), public.stroke_report(bigint,text) to anon, authenticated;
