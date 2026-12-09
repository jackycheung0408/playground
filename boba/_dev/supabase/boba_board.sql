-- 手搖大亨：一季挑戰（三個月）總資產排行榜（可重複執行）
-- 原則：前端不能直接讀寫資料表，只能呼叫下面 3 個函式；每台裝置每週一列、只保留最高資產；
-- 週次由伺服器用台灣時間決定；資產有上限；限制送出頻率；擋髒話（暱稱和店名都擋）；不同裝置檢舉 3 次自動隱藏。
-- has_bad_words 與足球／人生／毛孔共用（create or replace，內容相同）。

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
  p_device := pg_me(p_device);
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
    select id, name, shop, area, asset, rank, cups, device = pg_me(p_device) as me,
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
  p_device := pg_me(p_device);
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  insert into boba_reports(row_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update boba_runs set reports = reports + 1, hidden = (reports + 1 >= 3) where id = p_id;
  end if;
end $$;

revoke all on function public.boba_submit(text,text,text,text,bigint,int,int,int), public.boba_board(text,text), public.boba_report(bigint,text) from public;
grant execute on function public.boba_submit(text,text,text,text,bigint,int,int,int), public.boba_board(text,text), public.boba_report(bigint,text) to anon, authenticated;
