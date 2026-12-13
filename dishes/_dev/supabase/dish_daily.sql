-- 洗碗槽大作戰：每日排行榜（可重複執行）
-- 原則：前端不能直接讀寫資料表，只能呼叫下面 3 個函式；每台裝置每天一列、只保留最高分；
-- 日期由伺服器用台灣時間決定；分數有上限與合理性檢查；限制送出頻率；擋髒話；不同裝置檢舉 3 次自動隱藏。
-- has_bad_words 與其他遊戲共用（create or replace，內容相同）。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

create table if not exists public.dish_daily (
  id bigint generated always as identity primary key,
  day date not null,
  device text not null check (char_length(device) between 8 and 40),
  name text not null check (char_length(name) between 1 and 12),
  score int not null check (score between 0 and 60000),
  dishes int not null check (dishes between 0 and 120),
  best int not null check (best between 0 and 10),
  falls int not null check (falls between 0 and 200),
  reports int not null default 0,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (day, device),
  -- 計分公式：每次收櫃子 round(基本分加總 × (1 + 0.25×(n-1)))，碗盤 10～25 分、一次最多 10 個（×3.25）
  -- 上限：每個最多 25×3.25 = 81.25 分（再加四捨五入誤差）；下限：每個至少 10 分
  constraint dish_sane check (score*4 <= dishes*325 + dishes*4 and score >= dishes*10 and best <= dishes and (dishes = 0 or best >= 1))
);
create index if not exists dish_daily_rank on public.dish_daily (day, score desc) where not hidden;

create table if not exists public.dish_reports (
  row_id bigint not null references public.dish_daily(id) on delete cascade,
  device text not null check (char_length(device) between 8 and 40),
  created_at timestamptz not null default now(),
  primary key (row_id, device)
);

alter table public.dish_daily enable row level security;
alter table public.dish_reports enable row level security;
revoke all on public.dish_daily, public.dish_reports from anon, authenticated;

create or replace function public.dish_today() returns date language sql stable as $$
  select (now() at time zone 'Asia/Taipei')::date
$$;

-- 送出：同一裝置同一天只留最高分（名字可順便更新）
create or replace function public.dish_submit(p_device text, p_name text, p_score int, p_dishes int, p_best int, p_falls int)
returns text language plpgsql security definer set search_path = public as $$
declare d date := dish_today(); old dish_daily;
begin
  p_name := btrim(coalesce(p_name,''));
  if p_name = '' or char_length(p_name) > 12 then raise exception 'bad name'; end if;
  if has_bad_words(p_name) then raise exception 'bad words'; end if;
  if (select count(*) from dish_daily where updated_at > now() - interval '1 minute') >= 60 then raise exception 'busy'; end if;
  select * into old from dish_daily where day = d and device = p_device;
  if found then
    if old.updated_at > now() - interval '10 seconds' then raise exception 'too fast'; end if;
    if p_score > old.score then
      update dish_daily set name=p_name, score=p_score, dishes=p_dishes, best=p_best, falls=p_falls, updated_at=now() where id = old.id;
      return 'best';
    end if;
    update dish_daily set name=p_name where id = old.id and name <> p_name;
    return 'kept';
  end if;
  insert into dish_daily(day, device, name, score, dishes, best, falls) values (d, p_device, p_name, p_score, p_dishes, p_best, p_falls);
  return 'best';
end $$;

-- 排行榜：今天前 30 名、昨天冠軍、我今天的名次（不回傳 device）
create or replace function public.dish_board(p_device text) returns json language sql stable security definer set search_path = public as $$
  with t as (
    select id, name, score, dishes, best, device = p_device as me,
           rank() over (order by score desc, updated_at asc) as rk
    from dish_daily where day = dish_today() and not hidden
  )
  select json_build_object(
    'day', dish_today(),
    'top', coalesce((select json_agg(x order by x.rk) from (select id, name, score, dishes, best, me, rk from t where rk <= 30) x), '[]'::json),
    'mine', (select row_to_json(x) from (select id, name, score, dishes, best, me, rk from t where me) x),
    'total', (select count(*) from t),
    'yesterday', (select row_to_json(x) from (select name, score, dishes, best from dish_daily where day = dish_today() - 1 and not hidden order by score desc, updated_at asc limit 1) x)
  )
$$;

-- 檢舉：每台裝置對同一列只算一次，滿 3 次自動隱藏
create or replace function public.dish_report(p_id bigint, p_device text) returns void language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into dish_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update dish_daily set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.dish_submit(text,text,int,int,int,int), public.dish_board(text), public.dish_report(bigint,text) from public;
grant execute on function public.dish_submit(text,text,int,int,int,int), public.dish_board(text), public.dish_report(bigint,text) to anon, authenticated;
