-- 糖果高爾夫：每日一洞排行榜（可重複執行）
-- 原則：前端不能直接讀寫資料表，只能呼叫下面 3 個函式；每台裝置每天一列、只保留最好成績（桿數少、同桿比秒數）；
-- 日期由伺服器用台灣時間決定；桿數 1～10、秒數有下限；限制送出頻率；擋髒話；不同裝置檢舉 3 次自動隱藏。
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


create table if not exists public.golf_daily (
  id bigint generated always as identity primary key,
  day date not null,
  device text not null check (char_length(device) between 8 and 40),
  name text not null check (char_length(name) between 1 and 12),
  strokes int not null check (strokes between 1 and 10),
  sec int not null check (sec between 1 and 3600),
  par int not null check (par between 2 and 5),
  reports int not null default 0,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (day, device),
  -- 每一桿至少要等球停下來，不可能 1 秒打好幾桿
  constraint golf_sane check (sec >= strokes)
);
create index if not exists golf_daily_rank on public.golf_daily (day, strokes, sec) where not hidden;

create table if not exists public.golf_reports (
  row_id bigint not null references public.golf_daily(id) on delete cascade,
  device text not null check (char_length(device) between 8 and 40),
  created_at timestamptz not null default now(),
  primary key (row_id, device)
);

alter table public.golf_daily enable row level security;
alter table public.golf_reports enable row level security;
revoke all on public.golf_daily, public.golf_reports from anon, authenticated;

create or replace function public.golf_today() returns date language sql stable as $$
  select (now() at time zone 'Asia/Taipei')::date
$$;

-- 送出：同一裝置同一天只留最好成績（名字可順便更新）
create or replace function public.golf_submit(p_device text, p_name text, p_strokes int, p_sec int, p_par int)
returns text language plpgsql security definer set search_path = public as $$
declare d date := golf_today(); old golf_daily;
begin
  p_device := pg_me(p_device);
  p_name := btrim(coalesce(p_name,''));
  if p_name = '' or char_length(p_name) > 12 then raise exception 'bad name'; end if;
  if has_bad_words(p_name) then raise exception 'bad words'; end if;
  if (select count(*) from golf_daily where updated_at > now() - interval '1 minute') >= 60 then raise exception 'busy'; end if;
  select * into old from golf_daily where day = d and device = p_device;
  if found then
    if old.updated_at > now() - interval '10 seconds' then raise exception 'too fast'; end if;
    if p_strokes < old.strokes or (p_strokes = old.strokes and p_sec < old.sec) then
      update golf_daily set name=p_name, strokes=p_strokes, sec=p_sec, par=p_par, updated_at=now() where id = old.id;
      return 'best';
    end if;
    update golf_daily set name=p_name where id = old.id and name <> p_name;
    return 'kept';
  end if;
  insert into golf_daily(day, device, name, strokes, sec, par) values (d, p_device, p_name, p_strokes, p_sec, p_par);
  return 'best';
end $$;

-- 排行榜：今天前 30 名、昨天冠軍、我今天的名次（不回傳 device）
create or replace function public.golf_board(p_device text) returns json language sql stable security definer set search_path = public as $$
  with t as (
    select id, name, strokes, sec, par, device = pg_me(p_device) as me,
           rank() over (order by strokes asc, sec asc) as rk
    from golf_daily where day = golf_today() and not hidden
  )
  select json_build_object(
    'day', golf_today(),
    'top', coalesce((select json_agg(x order by x.rk) from (select id, name, strokes, sec, par, me, rk from t where rk <= 30) x), '[]'::json),
    'mine', (select row_to_json(x) from (select id, name, strokes, sec, par, me, rk from t where me) x),
    'total', (select count(*) from t),
    'yesterday', (select row_to_json(x) from (select name, strokes, sec from golf_daily where day = golf_today() - 1 and not hidden order by strokes asc, sec asc, updated_at asc limit 1) x)
  )
$$;

-- 檢舉：每台裝置對同一列只算一次，滿 3 次自動隱藏
create or replace function public.golf_report(p_id bigint, p_device text) returns void language plpgsql security definer set search_path = public as $$
begin
  p_device := pg_me(p_device);
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into golf_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update golf_daily set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.golf_submit(text,text,int,int,int), public.golf_board(text), public.golf_report(bigint,text) from public;
grant execute on function public.golf_submit(text,text,int,int,int), public.golf_board(text), public.golf_report(bigint,text) to anon, authenticated;
