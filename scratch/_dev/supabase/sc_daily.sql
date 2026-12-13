-- 刮刮樂老闆：今日 7 天挑戰排行榜（可重複執行）
-- 原則同 gf_daily：前端不能直接讀寫資料表，只能呼叫 sc_submit／sc_board／sc_report；
-- 每台裝置每天一列、只留最高分；日期由伺服器用台灣時間決定；分數有上限與合理性檢查；擋髒話；檢舉 3 次自動隱藏。
-- 分數＝第 7 天收店後的總資產（遊戲幣）。上限見 scratch/_dev/test.mjs（機器人 200 天都在範圍內）。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

create table if not exists public.sc_daily (
  id bigint generated always as identity primary key,
  day date not null,
  device text not null check (char_length(device) between 8 and 40),
  name text not null check (char_length(name) between 1 and 12),
  score int not null check (score between 0 and 300000),
  sold int not null check (sold between 0 and 2000),
  wins int not null check (wins between 0 and 2000),
  best int not null check (best between 0 and 500000),
  reports int not null default 0,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (day, device),
  constraint sc_sane check (score <= 3000 + sold*400 + wins*5000 and wins <= sold)
);
create index if not exists sc_daily_rank on public.sc_daily (day, score desc) where not hidden;

create table if not exists public.sc_reports (
  row_id bigint not null references public.sc_daily(id) on delete cascade,
  device text not null check (char_length(device) between 8 and 40),
  created_at timestamptz not null default now(),
  primary key (row_id, device)
);

alter table public.sc_daily enable row level security;
alter table public.sc_reports enable row level security;
revoke all on public.sc_daily, public.sc_reports from anon, authenticated;

create or replace function public.sc_today() returns date language sql stable as $$
  select (now() at time zone 'Asia/Taipei')::date
$$;

create or replace function public.sc_submit(p_device text, p_name text, p_score int, p_sold int, p_wins int, p_best int)
returns text language plpgsql security definer set search_path = public as $$
declare d date := sc_today(); old sc_daily;
begin
  p_name := btrim(coalesce(p_name,''));
  if p_name = '' or char_length(p_name) > 12 then raise exception 'bad name'; end if;
  if has_bad_words(p_name) then raise exception 'bad words'; end if;
  if (select count(*) from sc_daily where updated_at > now() - interval '1 minute') >= 60 then raise exception 'busy'; end if;
  select * into old from sc_daily where day = d and device = p_device;
  if found then
    if old.updated_at > now() - interval '10 seconds' then raise exception 'too fast'; end if;
    if p_score > old.score then
      update sc_daily set name=p_name, score=p_score, sold=p_sold, wins=p_wins, best=p_best, updated_at=now() where id = old.id;
      return 'best';
    end if;
    update sc_daily set name=p_name where id = old.id and name <> p_name;
    return 'kept';
  end if;
  insert into sc_daily(day, device, name, score, sold, wins, best) values (d, p_device, p_name, p_score, p_sold, p_wins, p_best);
  return 'best';
end $$;

create or replace function public.sc_board(p_device text) returns json language sql stable security definer set search_path = public as $$
  with t as (
    select id, name, score, sold, wins, best, device = p_device as me,
           rank() over (order by score desc, updated_at asc) as rk
    from sc_daily where day = sc_today() and not hidden
  )
  select json_build_object(
    'day', sc_today(),
    'top', coalesce((select json_agg(x order by x.rk) from (select id, name, score, sold, wins, best, me, rk from t where rk <= 30) x), '[]'::json),
    'mine', (select row_to_json(x) from (select id, name, score, sold, wins, best, me, rk from t where me) x),
    'total', (select count(*) from t),
    'yesterday', (select row_to_json(x) from (select name, score, sold, wins, best from sc_daily where day = sc_today() - 1 and not hidden order by score desc, updated_at asc limit 1) x)
  )
$$;

create or replace function public.sc_report(p_id bigint, p_device text) returns void language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into sc_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update sc_daily set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.sc_submit(text,text,int,int,int,int), public.sc_board(text), public.sc_report(bigint,text) from public;
grant execute on function public.sc_submit(text,text,int,int,int,int), public.sc_board(text), public.sc_report(bigint,text) to anon, authenticated;
