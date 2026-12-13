-- 早餐店老闆娘：每日挑戰排行榜（可重複執行）
-- 原則：前端不能直接讀寫資料表，只能呼叫下面 3 個函式；每台裝置每天一列、只保留最高分；
-- 日期由伺服器用台灣時間決定；分數有上限與合理性檢查；限制送出頻率；擋髒話；不同裝置檢舉 3 次自動隱藏。
-- has_bad_words 與其他遊戲共用（create or replace，內容相同）。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

create table if not exists public.bf_daily (
  id bigint generated always as identity primary key,
  day date not null,
  device text not null check (char_length(device) between 8 and 40),
  name text not null check (char_length(name) between 1 and 12),
  score int not null check (score between 0 and 12000),
  served int not null check (served between 0 and 45),
  lost int not null check (lost between 0 and 60),
  wrong int not null check (wrong between 0 and 200),
  reports int not null default 0,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (day, device),
  -- 計分：營收＋小費−浪費−多找的錢；一位客人最多 2 份餐（每份 ≤75）＋1 杯飲料（≤35）＋小費（≤35），所以每位 ≤ 220
  constraint bf_sane check (score <= served*220)
);
create index if not exists bf_daily_rank on public.bf_daily (day, score desc) where not hidden;

create table if not exists public.bf_reports (
  row_id bigint not null references public.bf_daily(id) on delete cascade,
  device text not null check (char_length(device) between 8 and 40),
  created_at timestamptz not null default now(),
  primary key (row_id, device)
);

alter table public.bf_daily enable row level security;
alter table public.bf_reports enable row level security;
revoke all on public.bf_daily, public.bf_reports from anon, authenticated;

create or replace function public.bf_today() returns date language sql stable as $$
  select (now() at time zone 'Asia/Taipei')::date
$$;

-- 送出：同一裝置同一天只留最高分（名字可順便更新）
create or replace function public.bf_submit(p_device text, p_name text, p_score int, p_served int, p_lost int, p_wrong int)
returns text language plpgsql security definer set search_path = public as $$
declare d date := bf_today(); old bf_daily;
begin
  p_name := btrim(coalesce(p_name,''));
  if p_name = '' or char_length(p_name) > 12 then raise exception 'bad name'; end if;
  if has_bad_words(p_name) then raise exception 'bad words'; end if;
  if (select count(*) from bf_daily where updated_at > now() - interval '1 minute') >= 60 then raise exception 'busy'; end if;
  select * into old from bf_daily where day = d and device = p_device;
  if found then
    if old.updated_at > now() - interval '10 seconds' then raise exception 'too fast'; end if;
    if p_score > old.score then
      update bf_daily set name=p_name, score=p_score, served=p_served, lost=p_lost, wrong=p_wrong, updated_at=now() where id = old.id;
      return 'best';
    end if;
    update bf_daily set name=p_name where id = old.id and name <> p_name;
    return 'kept';
  end if;
  insert into bf_daily(day, device, name, score, served, lost, wrong) values (d, p_device, p_name, p_score, p_served, p_lost, p_wrong);
  return 'best';
end $$;

-- 排行榜：今天前 30 名、昨天冠軍、我今天的名次（不回傳 device）
create or replace function public.bf_board(p_device text) returns json language sql stable security definer set search_path = public as $$
  with t as (
    select id, name, score, served, lost, wrong, device = p_device as me,
           rank() over (order by score desc, updated_at asc) as rk
    from bf_daily where day = bf_today() and not hidden
  )
  select json_build_object(
    'day', bf_today(),
    'top', coalesce((select json_agg(x order by x.rk) from (select id, name, score, served, lost, wrong, me, rk from t where rk <= 30) x), '[]'::json),
    'mine', (select row_to_json(x) from (select id, name, score, served, lost, wrong, me, rk from t where me) x),
    'total', (select count(*) from t),
    'yesterday', (select row_to_json(x) from (select name, score, served, lost, wrong from bf_daily where day = bf_today() - 1 and not hidden order by score desc, updated_at asc limit 1) x)
  )
$$;

-- 檢舉：每台裝置對同一列只算一次，滿 3 次自動隱藏
create or replace function public.bf_report(p_id bigint, p_device text) returns void language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into bf_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update bf_daily set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.bf_submit(text,text,int,int,int,int), public.bf_board(text), public.bf_report(bigint,text) from public;
grant execute on function public.bf_submit(text,text,int,int,int,int), public.bf_board(text), public.bf_report(bigint,text) to anon, authenticated;
