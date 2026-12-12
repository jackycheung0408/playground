-- 夾娃娃機台主：台主排行榜（可重複執行）
-- 原則：前端不能直接讀寫資料表，只能呼叫下面 3 個函式；每台裝置一列、只保留最高總資產；
-- 有上限與合理性檢查（資產 ≤ 20000 + 天數 × 8000，測試會跑最猛玩法確認放得下）；限制送出頻率；擋髒話；不同裝置檢舉 3 次自動隱藏。
-- has_bad_words 與其他遊戲共用（create or replace，內容相同）。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

create table if not exists public.cw_board (
  id bigint generated always as identity primary key,
  device text not null unique check (char_length(device) between 8 and 40),
  name text not null check (char_length(name) between 1 and 12),
  assets bigint not null check (assets >= 0),
  day int not null check (day between 1 and 36500),
  reports int not null default 0,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint cw_sane check (assets <= 20000 + day * 8000)
);
create index if not exists cw_board_rank on public.cw_board (assets desc) where not hidden;

create table if not exists public.cw_reports (
  row_id bigint not null references public.cw_board(id) on delete cascade,
  device text not null check (char_length(device) between 8 and 40),
  created_at timestamptz not null default now(),
  primary key (row_id, device)
);

alter table public.cw_board enable row level security;
alter table public.cw_reports enable row level security;
revoke all on public.cw_board, public.cw_reports from anon, authenticated;

-- 送出：同一裝置只留最高資產（名字可順便更新）
create or replace function public.cw_submit(p_device text, p_name text, p_assets bigint, p_day int)
returns text language plpgsql security definer set search_path = public as $$
declare old cw_board;
begin
  p_name := btrim(coalesce(p_name,''));
  if p_name = '' or char_length(p_name) > 12 then raise exception 'bad name'; end if;
  if has_bad_words(p_name) then raise exception 'bad words'; end if;
  if (select count(*) from cw_board where updated_at > now() - interval '1 minute') >= 60 then raise exception 'busy'; end if;
  select * into old from cw_board where device = p_device;
  if found then
    if old.updated_at > now() - interval '5 seconds' then raise exception 'too fast'; end if;
    if p_assets > old.assets then
      update cw_board set name=p_name, assets=p_assets, day=p_day, updated_at=now() where id = old.id;
      return 'best';
    end if;
    update cw_board set name=p_name where id = old.id and name <> p_name;
    return 'kept';
  end if;
  insert into cw_board(device, name, assets, day) values (p_device, p_name, p_assets, p_day);
  return 'best';
end $$;

-- 排行榜：前 30 名＋我的名次（不回傳 device）
create or replace function public.cw_board(p_device text) returns json language sql stable security definer set search_path = public as $$
  with t as (
    select id, name, assets, day, device = p_device as me,
           rank() over (order by assets desc, updated_at asc) as rk
    from cw_board where not hidden
  )
  select json_build_object(
    'top', coalesce((select json_agg(x order by x.rk) from (select id, name, assets, day, me, rk from t where rk <= 30) x), '[]'::json),
    'mine', (select row_to_json(x) from (select id, name, assets, day, me, rk from t where me) x),
    'total', (select count(*) from t)
  )
$$;

-- 檢舉：每台裝置對同一列只算一次，滿 3 次自動隱藏
create or replace function public.cw_report(p_id bigint, p_device text) returns void language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into cw_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update cw_board set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.cw_submit(text,text,bigint,int), public.cw_board(text), public.cw_report(bigint,text) from public;
grant execute on function public.cw_submit(text,text,bigint,int), public.cw_board(text), public.cw_report(bigint,text) to anon, authenticated;
