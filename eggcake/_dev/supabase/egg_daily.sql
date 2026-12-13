-- 跳房子雞蛋糕：每日排行榜（可重複執行）
-- 原則：前端不能直接讀寫資料表，只能呼叫下面 3 個函式；每台裝置每天一列、只保留最高分；
-- 日期由伺服器用台灣時間決定；分數有上限與合理性檢查；限制送出頻率；擋髒話；不同裝置檢舉 3 次自動隱藏。
-- has_bad_words 與其他遊戲共用（create or replace，內容相同）。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

create table if not exists public.egg_daily (
  id bigint generated always as identity primary key,
  day date not null,
  device text not null check (char_length(device) between 8 and 40),
  name text not null check (char_length(name) between 1 and 12),
  score int not null check (score between 0 and 60000),
  cakes int not null check (cakes between 0 and 300),
  best int not null check (best between 0 and 300),
  miss int not null check (miss between 0 and 300),
  reports int not null default 0,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (day, device),
  -- 計分公式：每顆 10 ＋ 金黃 5 ＋ 完美接 5 ＋ 連續加分（最多 10），所以每顆 10～30 分
  constraint egg_sane check (score <= cakes*30 and score >= cakes*10 and best <= cakes and (cakes = 0 or best >= 1))
);
create index if not exists egg_daily_rank on public.egg_daily (day, score desc) where not hidden;

create table if not exists public.egg_reports (
  row_id bigint not null references public.egg_daily(id) on delete cascade,
  device text not null check (char_length(device) between 8 and 40),
  created_at timestamptz not null default now(),
  primary key (row_id, device)
);

alter table public.egg_daily enable row level security;
alter table public.egg_reports enable row level security;
revoke all on public.egg_daily, public.egg_reports from anon, authenticated;

create or replace function public.egg_today() returns date language sql stable as $$
  select (now() at time zone 'Asia/Taipei')::date
$$;

-- 送出：同一裝置同一天只留最高分（名字可順便更新）
create or replace function public.egg_submit(p_device text, p_name text, p_score int, p_cakes int, p_best int, p_miss int)
returns text language plpgsql security definer set search_path = public as $$
declare d date := egg_today(); old egg_daily;
begin
  p_name := btrim(coalesce(p_name,''));
  if p_name = '' or char_length(p_name) > 12 then raise exception 'bad name'; end if;
  if has_bad_words(p_name) then raise exception 'bad words'; end if;
  if (select count(*) from egg_daily where updated_at > now() - interval '1 minute') >= 60 then raise exception 'busy'; end if;
  select * into old from egg_daily where day = d and device = p_device;
  if found then
    if old.updated_at > now() - interval '10 seconds' then raise exception 'too fast'; end if;
    if p_score > old.score then
      update egg_daily set name=p_name, score=p_score, cakes=p_cakes, best=p_best, miss=p_miss, updated_at=now() where id = old.id;
      return 'best';
    end if;
    update egg_daily set name=p_name where id = old.id and name <> p_name;
    return 'kept';
  end if;
  insert into egg_daily(day, device, name, score, cakes, best, miss) values (d, p_device, p_name, p_score, p_cakes, p_best, p_miss);
  return 'best';
end $$;

-- 排行榜：今天前 30 名、昨天冠軍、我今天的名次（不回傳 device）
create or replace function public.egg_board(p_device text) returns json language sql stable security definer set search_path = public as $$
  with t as (
    select id, name, score, cakes, best, device = p_device as me,
           rank() over (order by score desc, updated_at asc) as rk
    from egg_daily where day = egg_today() and not hidden
  )
  select json_build_object(
    'day', egg_today(),
    'top', coalesce((select json_agg(x order by x.rk) from (select id, name, score, cakes, best, me, rk from t where rk <= 30) x), '[]'::json),
    'mine', (select row_to_json(x) from (select id, name, score, cakes, best, me, rk from t where me) x),
    'total', (select count(*) from t),
    'yesterday', (select row_to_json(x) from (select name, score, cakes, best from egg_daily where day = egg_today() - 1 and not hidden order by score desc, updated_at asc limit 1) x)
  )
$$;

-- 檢舉：每台裝置對同一列只算一次，滿 3 次自動隱藏
create or replace function public.egg_report(p_id bigint, p_device text) returns void language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into egg_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update egg_daily set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.egg_submit(text,text,int,int,int,int), public.egg_board(text), public.egg_report(bigint,text) from public;
grant execute on function public.egg_submit(text,text,int,int,int,int), public.egg_board(text), public.egg_report(bigint,text) to anon, authenticated;
