-- 春聯小舖：每日字帖排行榜（可重複執行）
-- 原則：前端不能直接讀寫資料表，只能呼叫下面 3 個函式；每台裝置每天一列、只保留最高分；
-- 日期由伺服器用台灣時間決定；分數有上限與合理性檢查；限制送出頻率；擋髒話；不同裝置檢舉 3 次自動隱藏。
-- has_bad_words 與其他遊戲共用（create or replace，內容相同）。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

-- 全站帳號（_dev/supabase/pg_account.sql，要先套用）：有登入就用帳號 id，舊裝置編號被認領過也換成帳號（各遊戲一份相同的 create or replace）
create or replace function public.pg_me(p_device text) returns text
language plpgsql stable security definer set search_path = public as $$
declare u uuid := auth.uid(); o uuid;
begin
  if u is not null then return u::text; end if;
  if coalesce(p_device,'') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-' then raise exception 'bad device'; end if;
  select user_id into o from public.pg_devices where device = p_device;
  if found then return o::text; end if;
  return p_device;
end $$;


create table if not exists public.cl_daily (
  id bigint generated always as identity primary key,
  day date not null,
  device text not null check (char_length(device) between 8 and 40),
  name text not null check (char_length(name) between 1 and 12),
  score int not null check (score between 0 and 400),
  sec int not null check (sec between 8 and 7200),
  miss int not null check (miss between 0 and 400),
  reports int not null default 0,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (day, device),
  -- 計分：4 個字，每字＝筆順 max(0, 40-10×錯) ＋ 準確 0～60。錯 miss 次至少扣 min(40, 10×miss)
  constraint cl_sane check (score <= 400 - least(40, miss*10))
);
create index if not exists cl_daily_rank on public.cl_daily (day, score desc) where not hidden;

create table if not exists public.cl_reports (
  row_id bigint not null references public.cl_daily(id) on delete cascade,
  device text not null check (char_length(device) between 8 and 40),
  created_at timestamptz not null default now(),
  primary key (row_id, device)
);

alter table public.cl_daily enable row level security;
alter table public.cl_reports enable row level security;
revoke all on public.cl_daily, public.cl_reports from anon, authenticated;

create or replace function public.cl_today() returns date language sql stable as $$
  select (now() at time zone 'Asia/Taipei')::date
$$;

-- 送出：同一裝置同一天只留最高分（名字可順便更新）
create or replace function public.cl_submit(p_device text, p_name text, p_score int, p_sec int, p_miss int)
returns text language plpgsql security definer set search_path = public as $$
declare d date := cl_today(); old cl_daily;
begin
  p_device := pg_me(p_device);
  p_name := btrim(coalesce(p_name,''));
  if p_name = '' or char_length(p_name) > 12 then raise exception 'bad name'; end if;
  if has_bad_words(p_name) then raise exception 'bad words'; end if;
  if (select count(*) from cl_daily where updated_at > now() - interval '1 minute') >= 60 then raise exception 'busy'; end if;
  select * into old from cl_daily where day = d and device = p_device;
  if found then
    if old.updated_at > now() - interval '10 seconds' then raise exception 'too fast'; end if;
    if p_score > old.score then
      update cl_daily set name=p_name, score=p_score, sec=p_sec, miss=p_miss, updated_at=now() where id = old.id;
      return 'best';
    end if;
    update cl_daily set name=p_name where id = old.id and name <> p_name;
    return 'kept';
  end if;
  insert into cl_daily(day, device, name, score, sec, miss) values (d, p_device, p_name, p_score, p_sec, p_miss);
  return 'best';
end $$;

-- 排行榜：今天前 30 名、昨天狀元、我今天的名次（不回傳 device）。同分比錯得少、再比快
create or replace function public.cl_board(p_device text) returns json language sql stable security definer set search_path = public as $$
  with t as (
    select id, name, score, sec, miss, device = pg_me(p_device) as me,
           rank() over (order by score desc, miss asc, sec asc) as rk
    from cl_daily where day = cl_today() and not hidden
  )
  select json_build_object(
    'day', cl_today(),
    'top', coalesce((select json_agg(x order by x.rk) from (select id, name, score, sec, miss, me, rk from t where rk <= 30) x), '[]'::json),
    'mine', (select row_to_json(x) from (select id, name, score, sec, miss, me, rk from t where me) x),
    'total', (select count(*) from t),
    'yesterday', (select row_to_json(x) from (select name, score, sec, miss from cl_daily where day = cl_today() - 1 and not hidden order by score desc, miss asc, sec asc limit 1) x)
  )
$$;

-- 檢舉：每台裝置對同一列只算一次，滿 3 次自動隱藏
create or replace function public.cl_report(p_id bigint, p_device text) returns void language plpgsql security definer set search_path = public as $$
begin
  p_device := pg_me(p_device);
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into cl_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update cl_daily set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.cl_submit(text,text,int,int,int), public.cl_board(text), public.cl_report(bigint,text) from public;
grant execute on function public.cl_submit(text,text,int,int,int), public.cl_board(text), public.cl_report(bigint,text) to anon, authenticated;
