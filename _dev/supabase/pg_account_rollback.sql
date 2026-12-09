-- 全站帳號回滾：把 7 款排行榜函式還原成套用前（原檔內容，可重複執行），並停用 pg_* 函式。
-- 不刪資料表（pg_devices／pg_profiles／pg_town_links 與 fb_careers.uid、lives.uid 留著，資料不丟）；已存成帳號 id 的排行榜列留在表上，只是舊客戶端認不得。

-- ===== goldfish/_dev/supabase/gf_daily.sql（套用前版本）=====
-- 夜市撈撈樂：每日挑戰排行榜（可重複執行）
-- 原則：前端不能直接讀寫資料表，只能呼叫下面 3 個函式；每台裝置每天一列、只保留最高分；
-- 日期由伺服器用台灣時間決定；分數有上限與合理性檢查；限制送出頻率；擋髒話；不同裝置檢舉 3 次自動隱藏。
-- has_bad_words 與其他遊戲共用（create or replace，內容相同）。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

create table if not exists public.gf_daily (
  id bigint generated always as identity primary key,
  day date not null,
  device text not null check (char_length(device) between 8 and 40),
  name text not null check (char_length(name) between 1 and 12),
  score int not null check (score between 0 and 60000),
  fish int not null check (fish between 0 and 300),
  gold int not null check (gold between 0 and 40),
  big int not null check (big between 0 and 20),
  combo int not null check (combo between 0 and 300),
  reports int not null default 0,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (day, device),
  -- 計分公式：每網 round((魚分加總 + 5×n×(n-1)) × 倍率)，魚 10～100 分、倍率最高 3
  -- 上限：3×(fish×40 + gold×60 + fish×5×(big-1)) + fish（四捨五入誤差）；下限：每隻至少 10 分
  constraint gf_sane check (score <= 3*(fish*40 + gold*60 + fish*5*greatest(big-1,0)) + fish and score >= fish*10
    and gold <= fish and big <= fish and combo <= fish)
);
create index if not exists gf_daily_rank on public.gf_daily (day, score desc) where not hidden;

create table if not exists public.gf_reports (
  row_id bigint not null references public.gf_daily(id) on delete cascade,
  device text not null check (char_length(device) between 8 and 40),
  created_at timestamptz not null default now(),
  primary key (row_id, device)
);

alter table public.gf_daily enable row level security;
alter table public.gf_reports enable row level security;
revoke all on public.gf_daily, public.gf_reports from anon, authenticated;

create or replace function public.gf_today() returns date language sql stable as $$
  select (now() at time zone 'Asia/Taipei')::date
$$;

-- 送出：同一裝置同一天只留最高分（名字可順便更新）
create or replace function public.gf_submit(p_device text, p_name text, p_score int, p_fish int, p_gold int, p_big int, p_combo int)
returns text language plpgsql security definer set search_path = public as $$
declare d date := gf_today(); old gf_daily;
begin
  p_name := btrim(coalesce(p_name,''));
  if p_name = '' or char_length(p_name) > 12 then raise exception 'bad name'; end if;
  if has_bad_words(p_name) then raise exception 'bad words'; end if;
  if (select count(*) from gf_daily where updated_at > now() - interval '1 minute') >= 60 then raise exception 'busy'; end if;
  select * into old from gf_daily where day = d and device = p_device;
  if found then
    if old.updated_at > now() - interval '10 seconds' then raise exception 'too fast'; end if;
    if p_score > old.score then
      update gf_daily set name=p_name, score=p_score, fish=p_fish, gold=p_gold, big=p_big, combo=p_combo, updated_at=now() where id = old.id;
      return 'best';
    end if;
    update gf_daily set name=p_name where id = old.id and name <> p_name;
    return 'kept';
  end if;
  insert into gf_daily(day, device, name, score, fish, gold, big, combo) values (d, p_device, p_name, p_score, p_fish, p_gold, p_big, p_combo);
  return 'best';
end $$;

-- 排行榜：今天前 30 名、昨天冠軍、我今天的名次（不回傳 device）
create or replace function public.gf_board(p_device text) returns json language sql stable security definer set search_path = public as $$
  with t as (
    select id, name, score, fish, gold, big, device = p_device as me,
           rank() over (order by score desc, updated_at asc) as rk
    from gf_daily where day = gf_today() and not hidden
  )
  select json_build_object(
    'day', gf_today(),
    'top', coalesce((select json_agg(x order by x.rk) from (select id, name, score, fish, gold, big, me, rk from t where rk <= 30) x), '[]'::json),
    'mine', (select row_to_json(x) from (select id, name, score, fish, gold, big, me, rk from t where me) x),
    'total', (select count(*) from t),
    'yesterday', (select row_to_json(x) from (select name, score, fish, gold, big from gf_daily where day = gf_today() - 1 and not hidden order by score desc, updated_at asc limit 1) x)
  )
$$;

-- 檢舉：每台裝置對同一列只算一次，滿 3 次自動隱藏
create or replace function public.gf_report(p_id bigint, p_device text) returns void language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into gf_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update gf_daily set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.gf_submit(text,text,int,int,int,int,int), public.gf_board(text), public.gf_report(bigint,text) from public;
grant execute on function public.gf_submit(text,text,int,int,int,int,int), public.gf_board(text), public.gf_report(bigint,text) to anon, authenticated;

-- ===== bento/_dev/supabase/bento_daily.sql（套用前版本）=====
-- 今日便當：每日排行榜（可重複執行）
-- 原則：前端不能直接讀寫資料表，只能呼叫下面 3 個函式；每台裝置每天只收第一次完成的成績（之後送的一律不算）；
-- 日期由伺服器用台灣時間決定；分數必須等於計分公式；限制送出頻率；擋髒話；不同裝置檢舉 3 次自動隱藏。
-- has_bad_words 與其他遊戲共用（create or replace，內容相同）。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

create table if not exists public.bento_daily (
  id bigint generated always as identity primary key,
  day date not null,
  device text not null check (char_length(device) between 8 and 40),
  name text not null check (char_length(name) between 1 and 12),
  score int not null check (score between 100 and 3000),
  sec int not null check (sec between 1 and 86400),
  hints int not null check (hints between 0 and 13),
  reports int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (day, device),
  -- 計分公式：完成 1000＋速度獎勵（最多 2000，每秒 −10）−提示 300，最少 100
  constraint bento_sane check (score = greatest(100, 1000 + greatest(0, 2000 - sec*10) - hints*300))
);
create index if not exists bento_daily_rank on public.bento_daily (day, score desc, sec asc) where not hidden;

create table if not exists public.bento_reports (
  row_id bigint not null references public.bento_daily(id) on delete cascade,
  device text not null check (char_length(device) between 8 and 40),
  created_at timestamptz not null default now(),
  primary key (row_id, device)
);

alter table public.bento_daily enable row level security;
alter table public.bento_reports enable row level security;
revoke all on public.bento_daily, public.bento_reports from anon, authenticated;

create or replace function public.bento_today() returns date language sql stable as $$
  select (now() at time zone 'Asia/Taipei')::date
$$;

-- 送出：同一裝置同一天只收第一次（名字可順便更新）
create or replace function public.bento_submit(p_device text, p_name text, p_score int, p_sec int, p_hints int)
returns text language plpgsql security definer set search_path = public as $$
declare d date := bento_today(); old bento_daily;
begin
  p_name := btrim(coalesce(p_name,''));
  if p_name = '' or char_length(p_name) > 12 then raise exception 'bad name'; end if;
  if has_bad_words(p_name) then raise exception 'bad words'; end if;
  if (select count(*) from bento_daily where created_at > now() - interval '1 minute') >= 60 then raise exception 'busy'; end if;
  select * into old from bento_daily where day = d and device = p_device;
  if found then
    update bento_daily set name = p_name where id = old.id and name <> p_name;
    return 'kept';
  end if;
  insert into bento_daily(day, device, name, score, sec, hints) values (d, p_device, p_name, p_score, p_sec, p_hints);
  return 'first';
end $$;

-- 排行榜：今天前 30 名、昨天冠軍、我今天的名次（不回傳 device）
create or replace function public.bento_board(p_device text) returns json language sql stable security definer set search_path = public as $$
  with t as (
    select id, name, score, sec, hints, device = p_device as me,
           rank() over (order by score desc, sec asc) as rk
    from bento_daily where day = bento_today() and not hidden
  )
  select json_build_object(
    'day', bento_today(),
    'top', coalesce((select json_agg(x order by x.rk) from (select id, name, score, sec, hints, me, rk from t where rk <= 30) x), '[]'::json),
    'mine', (select row_to_json(x) from (select id, name, score, sec, hints, me, rk from t where me) x),
    'total', (select count(*) from t),
    'yesterday', (select row_to_json(x) from (select name, score, sec, hints from bento_daily where day = bento_today() - 1 and not hidden order by score desc, sec asc limit 1) x)
  )
$$;

-- 檢舉：每台裝置對同一列只算一次，滿 3 次自動隱藏
create or replace function public.bento_report(p_id bigint, p_device text) returns void language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into bento_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update bento_daily set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.bento_submit(text,text,int,int,int), public.bento_board(text), public.bento_report(bigint,text) from public;
grant execute on function public.bento_submit(text,text,int,int,int), public.bento_board(text), public.bento_report(bigint,text) to anon, authenticated;

-- ===== boba/_dev/supabase/boba_board.sql（套用前版本）=====
-- 手搖大亨：一季挑戰（三個月）總資產排行榜（可重複執行）
-- 原則：前端不能直接讀寫資料表，只能呼叫下面 3 個函式；每台裝置每週一列、只保留最高資產；
-- 週次由伺服器用台灣時間決定；資產有上限；限制送出頻率；擋髒話（暱稱和店名都擋）；不同裝置檢舉 3 次自動隱藏。
-- has_bad_words 與足球／人生／毛孔共用（create or replace，內容相同）。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

create table if not exists public.boba_runs (
  id bigint generated always as identity primary key,
  week date not null,
  device text not null check (char_length(device) between 8 and 40),
  name text not null check (char_length(name) between 1 and 12),
  shop text not null check (char_length(shop) between 1 and 8),
  area text not null check (area in ('res','biz','ind','edu')),
  -- 合理性檢查：一季最多賺不到 5 千萬；破產最低 -3 萬左右
  asset bigint not null check (asset between -200000 and 50000000),
  rank int not null check (rank between 1 and 6),
  cups int not null check (cups between 0 and 200000),
  days int not null check (days between 1 and 95),
  reports int not null default 0,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (week, device)
);
create index if not exists boba_runs_rank on public.boba_runs (week, asset desc) where not hidden;

create table if not exists public.boba_reports (
  row_id bigint not null references public.boba_runs(id) on delete cascade,
  device text not null check (char_length(device) between 8 and 40),
  created_at timestamptz not null default now(),
  primary key (row_id, device)
);

alter table public.boba_runs enable row level security;
alter table public.boba_reports enable row level security;
revoke all on public.boba_runs, public.boba_reports from anon, authenticated;

-- 本週一（台灣時間）
create or replace function public.boba_week() returns date language sql stable as $$
  select date_trunc('week', now() at time zone 'Asia/Taipei')::date
$$;

create or replace function public.boba_submit(p_device text, p_name text, p_shop text, p_area text, p_asset bigint, p_rank int, p_cups int, p_days int)
returns text language plpgsql security definer set search_path = public as $$
declare w date := boba_week(); old boba_runs;
begin
  p_name := btrim(coalesce(p_name,'')); p_shop := btrim(coalesce(p_shop,''));
  if p_name = '' or char_length(p_name) > 12 then raise exception 'bad name'; end if;
  if p_shop = '' or char_length(p_shop) > 8 then raise exception 'bad shop'; end if;
  if has_bad_words(p_name) or has_bad_words(p_shop) then raise exception 'bad words'; end if;
  if (select count(*) from boba_runs where updated_at > now() - interval '1 minute') >= 60 then raise exception 'busy'; end if;
  select * into old from boba_runs where week = w and device = p_device;
  if found then
    if old.updated_at > now() - interval '10 seconds' then raise exception 'too fast'; end if;
    if p_asset > old.asset then
      update boba_runs set name=p_name, shop=p_shop, area=p_area, asset=p_asset, rank=p_rank, cups=p_cups, days=p_days, updated_at=now() where id = old.id;
      return 'best';
    end if;
    update boba_runs set name=p_name where id = old.id and name <> p_name;
    return 'kept';
  end if;
  insert into boba_runs(week, device, name, shop, area, asset, rank, cups, days) values (w, p_device, p_name, p_shop, p_area, p_asset, p_rank, p_cups, p_days);
  return 'best';
end $$;

-- 排行榜：本週（week）或歷史（all，每台裝置取最好的一次）前 30 名＋我的名次（不回傳 device）
create or replace function public.boba_board(p_device text, p_scope text default 'week') returns json language sql stable security definer set search_path = public as $$
  with b as (
    select distinct on (device) * from boba_runs
    where not hidden and (p_scope = 'all' or week = boba_week())
    order by device, asset desc
  ), t as (
    select id, name, shop, area, asset, rank, cups, device = p_device as me,
           rank() over (order by asset desc, cups desc) as rk
    from b
  )
  select json_build_object(
    'top', coalesce((select json_agg(x order by x.rk) from (select id, name, shop, area, asset, rank, cups, me, rk from t where rk <= 30) x), '[]'::json),
    'mine', (select row_to_json(x) from (select id, name, shop, area, asset, rank, cups, me, rk from t where me) x),
    'total', (select count(*) from t)
  )
$$;

create or replace function public.boba_report(p_id bigint, p_device text) returns void language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into boba_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update boba_runs set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.boba_submit(text,text,text,text,bigint,int,int,int), public.boba_board(text,text), public.boba_report(bigint,text) from public;
grant execute on function public.boba_submit(text,text,text,text,bigint,int,int,int), public.boba_board(text,text), public.boba_report(bigint,text) to anon, authenticated;

-- ===== chunlian/_dev/supabase/cl_daily.sql（套用前版本）=====
-- 春聯小舖：每日字帖排行榜（可重複執行）
-- 原則：前端不能直接讀寫資料表，只能呼叫下面 3 個函式；每台裝置每天一列、只保留最高分；
-- 日期由伺服器用台灣時間決定；分數有上限與合理性檢查；限制送出頻率；擋髒話；不同裝置檢舉 3 次自動隱藏。
-- has_bad_words 與其他遊戲共用（create or replace，內容相同）。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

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
    select id, name, score, sec, miss, device = p_device as me,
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
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into cl_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update cl_daily set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.cl_submit(text,text,int,int,int), public.cl_board(text), public.cl_report(bigint,text) from public;
grant execute on function public.cl_submit(text,text,int,int,int), public.cl_board(text), public.cl_report(bigint,text) to anon, authenticated;

-- ===== golf/_dev/supabase/golf_daily.sql（套用前版本）=====
-- 糖果高爾夫：每日一洞排行榜（可重複執行）
-- 原則：前端不能直接讀寫資料表，只能呼叫下面 3 個函式；每台裝置每天一列、只保留最好成績（桿數少、同桿比秒數）；
-- 日期由伺服器用台灣時間決定；桿數 1～10、秒數有下限；限制送出頻率；擋髒話；不同裝置檢舉 3 次自動隱藏。
-- has_bad_words 與其他遊戲共用（create or replace，內容相同）。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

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
    select id, name, strokes, sec, par, device = p_device as me,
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
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into golf_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update golf_daily set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.golf_submit(text,text,int,int,int), public.golf_board(text), public.golf_report(bigint,text) from public;
grant execute on function public.golf_submit(text,text,int,int,int), public.golf_board(text), public.golf_report(bigint,text) to anon, authenticated;

-- ===== pore/_dev/supabase/pore_daily.sql（套用前版本）=====
-- 毛孔小診所：每日挑戰排行榜（可重複執行）
-- 原則：前端不能直接讀寫資料表，只能呼叫下面 4 個函式；每台裝置每天一列、只保留最高分；
-- 日期由伺服器用台灣時間決定；分數有上限與合理性檢查；限制送出頻率；擋髒話；不同裝置檢舉 3 次自動隱藏。
-- has_bad_words 與足球／人生共用（create or replace，內容相同）。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

create table if not exists public.pore_daily (
  id bigint generated always as identity primary key,
  day date not null,
  device text not null check (char_length(device) between 8 and 40),
  name text not null check (char_length(name) between 1 and 12),
  score int not null check (score between 0 and 6000),
  pct int not null check (pct between 0 and 100),
  sec int not null check (sec between 3 and 7200),
  rare int not null check (rare between 0 and 25),
  longest numeric(4,1) not null check (longest between 0 and 30),
  reports int not null default 0,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (day, device),
  -- 計分公式：清除率×10＋稀有×150＋最長×30＋速度獎勵（最多 600）
  constraint pore_sane check (score <= pct*10 + rare*150 + ceil(longest*30) + 602 and score >= pct*10)
);
create index if not exists pore_daily_rank on public.pore_daily (day, score desc) where not hidden;

create table if not exists public.pore_reports (
  row_id bigint not null references public.pore_daily(id) on delete cascade,
  device text not null check (char_length(device) between 8 and 40),
  created_at timestamptz not null default now(),
  primary key (row_id, device)
);

-- 前端不能直接碰資料表（device 不外流、不能亂改）
alter table public.pore_daily enable row level security;
alter table public.pore_reports enable row level security;
revoke all on public.pore_daily, public.pore_reports from anon, authenticated;

create or replace function public.pore_today() returns date language sql stable as $$
  select (now() at time zone 'Asia/Taipei')::date
$$;

-- 送出：同一裝置同一天只留最高分（名字可順便更新）
create or replace function public.pore_submit(p_device text, p_name text, p_score int, p_pct int, p_sec int, p_rare int, p_longest numeric)
returns text language plpgsql security definer set search_path = public as $$
declare d date := pore_today(); old pore_daily;
begin
  p_name := btrim(coalesce(p_name,''));
  if p_name = '' or char_length(p_name) > 12 then raise exception 'bad name'; end if;
  if has_bad_words(p_name) then raise exception 'bad words'; end if;
  if (select count(*) from pore_daily where updated_at > now() - interval '1 minute') >= 60 then raise exception 'busy'; end if;
  select * into old from pore_daily where day = d and device = p_device;
  if found then
    if old.updated_at > now() - interval '10 seconds' then raise exception 'too fast'; end if;
    if p_score > old.score then
      update pore_daily set name=p_name, score=p_score, pct=p_pct, sec=p_sec, rare=p_rare, longest=p_longest, updated_at=now() where id = old.id;
      return 'best';
    end if;
    update pore_daily set name=p_name where id = old.id and name <> p_name;
    return 'kept';
  end if;
  insert into pore_daily(day, device, name, score, pct, sec, rare, longest) values (d, p_device, p_name, p_score, p_pct, p_sec, p_rare, p_longest);
  return 'best';
end $$;

-- 排行榜：今天前 30 名、昨天冠軍、我今天的名次（不回傳 device）
create or replace function public.pore_board(p_device text) returns json language sql stable security definer set search_path = public as $$
  with t as (
    select id, name, score, pct, sec, rare, longest, device = p_device as me,
           rank() over (order by score desc, sec asc) as rk
    from pore_daily where day = pore_today() and not hidden
  )
  select json_build_object(
    'day', pore_today(),
    'top', coalesce((select json_agg(x order by x.rk) from (select id, name, score, pct, sec, rare, longest, me, rk from t where rk <= 30) x), '[]'::json),
    'mine', (select row_to_json(x) from (select id, name, score, pct, sec, rare, longest, me, rk from t where me) x),
    'total', (select count(*) from t),
    'yesterday', (select row_to_json(x) from (select name, score, pct, sec from pore_daily where day = pore_today() - 1 and not hidden order by score desc, sec asc limit 1) x)
  )
$$;

-- 檢舉：每台裝置對同一列只算一次，滿 3 次自動隱藏
create or replace function public.pore_report(p_id bigint, p_device text) returns void language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into pore_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update pore_daily set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.pore_submit(text,text,int,int,int,int,numeric), public.pore_board(text), public.pore_report(bigint,text) from public;
grant execute on function public.pore_submit(text,text,int,int,int,int,numeric), public.pore_board(text), public.pore_report(bigint,text) to anon, authenticated;

-- ===== zombie/_dev/supabase/zb_endless.sql（套用前版本）=====
-- 跳跳殭屍攻菜園：無盡模式排行榜（可重複執行）
-- 原則：前端不能直接讀寫資料表，只能呼叫下面 3 個函式；每台裝置只留歷史最高分；
-- 分數有上限與合理性檢查；限制送出頻率；擋髒話；不同裝置檢舉 3 次自動隱藏。
-- has_bad_words 與其他遊戲共用（create or replace，內容相同）。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

create table if not exists public.zb_endless (
  id bigint generated always as identity primary key,
  device text not null unique check (char_length(device) between 8 and 40),
  name text not null check (char_length(name) between 1 and 12),
  score int not null check (score between 0 and 50000000),
  rounds int not null check (rounds between 0 and 500),
  kills int not null check (kills between 0 and 20000),
  jars int not null check (jars between 0 and 3000),
  reports int not null default 0,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  -- 分數＝100×破甕 + 2×蔬菜賞金（每棵最多 75）+ Σ300×第幾座菜園 = 150×rounds×(rounds+1)
  constraint zb_sane check (score <= 100*jars + 150*kills + 150*rounds*(rounds+1)
    and jars <= 5*(rounds+1) and kills <= 30*(rounds+1) and jars >= 5*rounds)
);
create index if not exists zb_endless_rank on public.zb_endless (score desc) where not hidden;

create table if not exists public.zb_reports (
  row_id bigint not null references public.zb_endless(id) on delete cascade,
  device text not null check (char_length(device) between 8 and 40),
  created_at timestamptz not null default now(),
  primary key (row_id, device)
);

alter table public.zb_endless enable row level security;
alter table public.zb_reports enable row level security;
revoke all on public.zb_endless, public.zb_reports from anon, authenticated;

-- 送出：同一裝置只留最高分（名字可順便更新）
create or replace function public.zb_submit(p_device text, p_name text, p_score int, p_rounds int, p_kills int, p_jars int)
returns text language plpgsql security definer set search_path = public as $$
declare old zb_endless;
begin
  p_name := btrim(coalesce(p_name,''));
  if p_name = '' or char_length(p_name) > 12 then raise exception 'bad name'; end if;
  if has_bad_words(p_name) then raise exception 'bad words'; end if;
  if (select count(*) from zb_endless where updated_at > now() - interval '1 minute') >= 60 then raise exception 'busy'; end if;
  select * into old from zb_endless where device = p_device;
  if found then
    if old.updated_at > now() - interval '10 seconds' then raise exception 'too fast'; end if;
    if p_score > old.score then
      update zb_endless set name=p_name, score=p_score, rounds=p_rounds, kills=p_kills, jars=p_jars, updated_at=now() where id = old.id;
      return 'best';
    end if;
    update zb_endless set name=p_name where id = old.id and name <> p_name;
    return 'kept';
  end if;
  insert into zb_endless(device, name, score, rounds, kills, jars) values (p_device, p_name, p_score, p_rounds, p_kills, p_jars);
  return 'best';
end $$;

-- 排行榜：前 30 名、我的名次、總人數（不回傳 device）
create or replace function public.zb_board(p_device text) returns json language sql stable security definer set search_path = public as $$
  with t as (
    select id, name, score, rounds, jars, device = p_device as me,
           rank() over (order by score desc, updated_at asc) as rk
    from zb_endless where not hidden
  )
  select json_build_object(
    'top', coalesce((select json_agg(x order by x.rk) from (select id, name, score, rounds, jars, me, rk from t where rk <= 30) x), '[]'::json),
    'mine', (select row_to_json(x) from (select id, name, score, rounds, jars, me, rk from t where me) x),
    'total', (select count(*) from t)
  )
$$;

-- 檢舉：每台裝置對同一列只算一次，滿 3 次自動隱藏
create or replace function public.zb_report(p_id bigint, p_device text) returns void language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into zb_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update zb_endless set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.zb_submit(text,text,int,int,int,int), public.zb_board(text), public.zb_report(bigint,text) from public;
grant execute on function public.zb_submit(text,text,int,int,int,int), public.zb_board(text), public.zb_report(bigint,text) to anon, authenticated;

revoke execute on function public.pg_claim(text[],text), public.pg_merge_start(), public.pg_merge(text), public.pg_town_link(bigint,text), public.pg_whoami(), public.pg_delete_account() from authenticated;
