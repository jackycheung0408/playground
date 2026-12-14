-- Playground 全站帳號（階段一：身分）。可重複執行。
-- 套用順序：pg_scores.sql → 本檔 → 各遊戲排行榜 SQL（pg_me 讀本檔的 pg_devices；pg_scores.sql 的 pg_submit／pg_board／pg_report 也呼叫 pg_me）。
-- 原則：
--   * 身分 = Supabase Auth 使用者（第一次開站自動匿名登入；之後可綁信箱）。資料表一律 RLS 全關、不開放直接讀寫，只能呼叫下面的函式。
--   * 排行榜資料表沿用 device 欄位：有登入就存 auth.uid()::text，沒登入（舊版快取的客戶端）才用裝置編號；
--     已被帳號認領的裝置編號，舊客戶端送來也會自動換成那個帳號（pg_me）。
--   * 舊裝置紀錄由 pg_claim 搬到帳號（同一天兩筆留成績好的）。一個裝置編號只能被一個帳號認領。
--   * 信箱已經屬於別的帳號：匿名帳號先 pg_merge_start 拿一次性合併碼 → 用信箱登入 → pg_merge(合併碼)，把匿名帳號的東西併過去。
--   * 小豬鎮：pg_town_link(rid, pin) 用 town_auth 驗過裝置金鑰才把角色掛到帳號；一個角色只屬於一個帳號，不搶。
--   * 刪帳號 pg_delete_account：刪所有排行榜紀錄（帳號 id 與認領過的裝置編號，掃所有有 device 欄位的表）、足球生涯、追思、連結的小豬鎮角色（鎮長自動交接給最早的居民，最後一人則整個小鎮刪除），最後刪 Auth 使用者。

-- ── 資料表 ──
create table if not exists public.pg_devices (
  device text primary key check (char_length(device) between 8 and 40),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists pg_devices_user on public.pg_devices(user_id);

create table if not exists public.pg_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nick text check (nick is null or char_length(nick) between 1 and 12),
  tag int not null default (1000 + floor(random() * 9000))::int check (tag between 1000 and 9999),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pg_town_links (
  resident_id bigint primary key references public.town_residents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists pg_town_links_user on public.pg_town_links(user_id);

create table if not exists public.pg_merge_codes (
  code text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null
);

alter table public.pg_devices enable row level security;
alter table public.pg_profiles enable row level security;
alter table public.pg_town_links enable row level security;
alter table public.pg_merge_codes enable row level security;
revoke all on public.pg_devices, public.pg_profiles, public.pg_town_links, public.pg_merge_codes from anon, authenticated;

-- 足球生涯、追思館：新增時自動記下帳號（客戶端帶使用者 JWT 才有值；舊客戶端是 null）
alter table public.fb_careers add column if not exists uid uuid default auth.uid();
alter table public.lives add column if not exists uid uuid default auth.uid();
create index if not exists fb_careers_uid on public.fb_careers(uid) where uid is not null;
create index if not exists lives_uid on public.lives(uid) where uid is not null;

-- ── 排行榜用的身分（各遊戲 SQL 也有一份相同的 create or replace） ──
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

-- ── 把 from 的排行榜紀錄搬給 to（同一期兩筆留成績好的；內部用） ──
create or replace function public.pg_move(p_from text, p_to text) returns int
language plpgsql security definer set search_path = public as $$
declare n int := 0; k int;
begin
  if p_from is null or p_to is null or p_from = p_to then return 0; end if;
  perform set_config('pg.nocandy', '1', true);   -- 搬舊紀錄不發糖果
  -- 夜市撈撈樂：score 高者勝
  delete from gf_daily a using gf_daily b where a.device = p_from and b.device = p_to and a.day = b.day and a.score <= b.score;
  delete from gf_daily b using gf_daily a where a.device = p_from and b.device = p_to and a.day = b.day;
  update gf_daily set device = p_to where device = p_from; get diagnostics k = row_count; n := n + k;
  -- 今日便當：score 高、sec 少
  delete from bento_daily a using bento_daily b where a.device = p_from and b.device = p_to and a.day = b.day and (a.score, -a.sec) <= (b.score, -b.sec);
  delete from bento_daily b using bento_daily a where a.device = p_from and b.device = p_to and a.day = b.day;
  update bento_daily set device = p_to where device = p_from; get diagnostics k = row_count; n := n + k;
  -- 手搖大亨（每週）：asset 高、cups 多
  delete from boba_runs a using boba_runs b where a.device = p_from and b.device = p_to and a.week = b.week and (a.asset, a.cups) <= (b.asset, b.cups);
  delete from boba_runs b using boba_runs a where a.device = p_from and b.device = p_to and a.week = b.week;
  update boba_runs set device = p_to where device = p_from; get diagnostics k = row_count; n := n + k;
  -- 春聯小舖：score 高、miss 少、sec 少
  delete from cl_daily a using cl_daily b where a.device = p_from and b.device = p_to and a.day = b.day and (a.score, -a.miss, -a.sec) <= (b.score, -b.miss, -b.sec);
  delete from cl_daily b using cl_daily a where a.device = p_from and b.device = p_to and a.day = b.day;
  update cl_daily set device = p_to where device = p_from; get diagnostics k = row_count; n := n + k;
  -- 糖果高爾夫：strokes 少、sec 少
  delete from golf_daily a using golf_daily b where a.device = p_from and b.device = p_to and a.day = b.day and (-a.strokes, -a.sec) <= (-b.strokes, -b.sec);
  delete from golf_daily b using golf_daily a where a.device = p_from and b.device = p_to and a.day = b.day;
  update golf_daily set device = p_to where device = p_from; get diagnostics k = row_count; n := n + k;
  -- 毛孔小診所：score 高、sec 少
  delete from pore_daily a using pore_daily b where a.device = p_from and b.device = p_to and a.day = b.day and (a.score, -a.sec) <= (b.score, -b.sec);
  delete from pore_daily b using pore_daily a where a.device = p_from and b.device = p_to and a.day = b.day;
  update pore_daily set device = p_to where device = p_from; get diagnostics k = row_count; n := n + k;
  -- 跳跳殭屍（每人一筆歷史最高）：score 高
  delete from zb_endless a using zb_endless b where a.device = p_from and b.device = p_to and a.score <= b.score;
  delete from zb_endless b using zb_endless a where a.device = p_from and b.device = p_to;
  update zb_endless set device = p_to where device = p_from; get diagnostics k = row_count; n := n + k;
  -- 檢舉紀錄（誰檢舉過哪筆）一起搬，重複的丟掉
  delete from gf_reports a using gf_reports b where a.device = p_from and b.device = p_to and a.row_id = b.row_id;
  update gf_reports set device = p_to where device = p_from;
  delete from bento_reports a using bento_reports b where a.device = p_from and b.device = p_to and a.row_id = b.row_id;
  update bento_reports set device = p_to where device = p_from;
  delete from boba_reports a using boba_reports b where a.device = p_from and b.device = p_to and a.row_id = b.row_id;
  update boba_reports set device = p_to where device = p_from;
  delete from cl_reports a using cl_reports b where a.device = p_from and b.device = p_to and a.row_id = b.row_id;
  update cl_reports set device = p_to where device = p_from;
  delete from golf_reports a using golf_reports b where a.device = p_from and b.device = p_to and a.row_id = b.row_id;
  update golf_reports set device = p_to where device = p_from;
  delete from pore_reports a using pore_reports b where a.device = p_from and b.device = p_to and a.row_id = b.row_id;
  update pore_reports set device = p_to where device = p_from;
  delete from zb_reports a using zb_reports b where a.device = p_from and b.device = p_to and a.row_id = b.row_id;
  update zb_reports set device = p_to where device = p_from;
  -- 全站共用榜 pg_scores：同一款同一天兩筆，留成績好的（pg_games.low_better 決定高好或低好）
  delete from pg_scores a using pg_scores b, pg_games g where a.device = p_from and b.device = p_to and a.game = b.game and a.day = b.day and g.game = a.game
    and (case when g.low_better then a.score >= b.score else a.score <= b.score end);
  delete from pg_scores b using pg_scores a where a.device = p_from and b.device = p_to and a.game = b.game and a.day = b.day;
  update pg_scores set device = p_to where device = p_from; get diagnostics k = row_count; n := n + k;
  delete from pg_reports a using pg_reports b where a.device = p_from and b.device = p_to and a.game = b.game and a.target = b.target;
  update pg_reports set device = p_to where device = p_from;
  delete from pg_reports a using pg_reports b where a.target = p_from and b.target = p_to and a.game = b.game and a.device = b.device;
  update pg_reports set target = p_to where target = p_from;
  perform set_config('pg.nocandy', '', true);
  return n;
end $$;
revoke all on function public.pg_move(text,text) from public, anon, authenticated;

-- ── 認領這台裝置的舊紀錄（最多 6 個裝置編號：pg.dev、fb-dev、各遊戲舊鍵） ──
create or replace function public.pg_claim(p_devices text[], p_nick text default null) returns json
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); d text; o uuid; n int := 0; took int := 0; k int;
begin
  if u is null then raise exception '請先登入'; end if;
  if coalesce(array_length(p_devices, 1), 0) > 6 then raise exception 'too many'; end if;
  insert into pg_profiles(user_id) values (u) on conflict do nothing;
  p_nick := btrim(coalesce(p_nick, ''));
  if p_nick <> '' and char_length(p_nick) <= 12 and not has_bad_words(p_nick) then
    update pg_profiles set nick = p_nick, updated_at = now() where user_id = u and nick is null;
  end if;
  foreach d in array coalesce(p_devices, '{}') loop
    continue when char_length(coalesce(d,'')) not between 8 and 40 or d ~* '^[0-9a-f]{8}-[0-9a-f]{4}-';
    select user_id into o from pg_devices where device = d;
    if found and o <> u then continue; end if;   -- 已經是別的帳號的，不搶
    if not found then insert into pg_devices(device, user_id) values (d, u); took := took + 1; end if;
    n := n + pg_move(d, u::text);
    update fb_careers set uid = u where device = d and uid is null; get diagnostics k = row_count; n := n + k;
  end loop;
  return json_build_object('ok', true, 'claimed', took, 'moved', n);
end $$;

-- ── 合併：匿名帳號拿合併碼（30 分鐘有效、一次性） ──
create or replace function public.pg_merge_start() returns text
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); c text;
begin
  if u is null then raise exception '請先登入'; end if;
  if not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then raise exception '只有訪客帳號需要合併'; end if;
  delete from pg_merge_codes where user_id = u or expires_at < now();
  c := encode(extensions.gen_random_bytes(18), 'hex');
  insert into pg_merge_codes(code, user_id, expires_at) values (c, u, now() + interval '30 minutes');
  return c;
end $$;

-- ── 合併：用信箱登入後，把合併碼對應的匿名帳號併進目前帳號，然後刪掉那個匿名帳號 ──
create or replace function public.pg_merge(p_code text) returns json
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); f uuid; n int;
begin
  if u is null then raise exception '請先登入'; end if;
  select user_id into f from pg_merge_codes where code = p_code and expires_at > now();
  if not found then return json_build_object('ok', false, 'error', '合併碼過期了'); end if;
  delete from pg_merge_codes where code = p_code;
  if f = u then return json_build_object('ok', true, 'moved', 0); end if;
  if not exists (select 1 from auth.users where id = f and is_anonymous) then return json_build_object('ok', false, 'error', '只能合併訪客帳號'); end if;
  insert into pg_profiles(user_id) values (u) on conflict do nothing;
  update pg_profiles p set nick = q.nick, updated_at = now() from pg_profiles q where p.user_id = u and q.user_id = f and p.nick is null and q.nick is not null;
  n := pg_move(f::text, u::text);
  update pg_devices set user_id = u where user_id = f;
  update pg_town_links set user_id = u where user_id = f;
  update fb_careers set uid = u where uid = f;
  update lives set uid = u where uid = f;
  if to_regclass('public.pg_candy') is not null then
    update pg_candy set user_id = u where user_id = f;
    insert into pg_ach(user_id, code, at) select u, code, at from pg_ach where user_id = f on conflict do nothing;
    insert into pg_owned(user_id, item, at) select u, item, at from pg_owned where user_id = f on conflict do nothing;
  end if;
  delete from auth.users where id = f;
  return json_build_object('ok', true, 'moved', n);
end $$;

-- ── 小豬鎮：驗過裝置金鑰就把角色掛到帳號 ──
create or replace function public.pg_town_link(rid bigint, pin text) returns text
language plpgsql security definer set search_path = public as $$
#variable_conflict use_variable
declare u uuid := auth.uid(); r public.town_residents; o uuid;
begin
  if u is null then return 'nologin'; end if;
  select user_id into o from pg_town_links where resident_id = rid;
  if found then return case when o = u then 'ok' else 'other' end; end if;
  begin
    r := public.town_auth(rid, pin);   -- 金鑰失效會 raise；舊 4 碼 pin 錯會累計（和登入一樣）
  exception when others then return 'bad';
  end;
  if r.id is null then return 'bad'; end if;
  insert into pg_town_links(resident_id, user_id) values (rid, u) on conflict do nothing;
  if to_regprocedure('public.pg_town_grant(uuid)') is not null then perform pg_town_grant(u); end if;
  return 'ok';
end $$;


-- ── 刪除帳號（含小豬鎮角色） ──
create or replace function public.pg_delete_account() returns json
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); me text; ids text[]; tb text; r public.town_residents; heir bigint; towns int := 0;
begin
  if u is null then raise exception '請先登入'; end if;
  me := u::text;
  -- 這個帳號＋它認領過的所有舊裝置編號：每張有 device 欄位的表（各遊戲舊榜、pg_scores、檢舉紀錄、足球生涯…）一律刪
  ids := array(select device from pg_devices where user_id = u) || me;
  for tb in select c.table_name::text from information_schema.columns c join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name
            where c.table_schema = 'public' and t.table_type = 'BASE TABLE' and c.column_name = 'device' and c.table_name <> 'pg_devices' loop
    execute format('delete from public.%I where device = any($1)', tb) using ids;
  end loop;
  delete from pg_reports where target = any(ids);
  delete from fb_careers where uid = u;
  delete from lives where uid = u;
  for r in select x.* from town_residents x join pg_town_links l on l.resident_id = x.id where l.user_id = u for update of x loop
    if r.mayor then
      select id into heir from town_residents where town_id = r.town_id and id <> r.id order by id limit 1;
      if heir is null then delete from town_towns where id = r.town_id; towns := towns + 1; continue; end if;
      update town_residents set mayor = true where id = heir;
    end if;
    delete from town_residents where id = r.id;
    update town_residents set place = 'street' where town_id = r.town_id and place = 'home:' || r.id;
    insert into town_events(town_id, actor, kind, msg) values (r.town_id, r.id, 'leave', r.name || ' 搬離了小鎮');
    towns := towns + 1;
  end loop;
  delete from auth.users where id = u;   -- 連帶刪 pg_profiles、pg_devices、pg_town_links、pg_merge_codes
  return json_build_object('ok', true, 'towns', towns);
end $$;

revoke all on function public.pg_claim(text[],text), public.pg_merge_start(), public.pg_merge(text), public.pg_town_link(bigint,text),
  public.pg_delete_account() from public, anon;
grant execute on function public.pg_claim(text[],text), public.pg_merge_start(), public.pg_merge(text), public.pg_town_link(bigint,text),
  public.pg_delete_account() to authenticated;

-- ════════ 階段二：玩家卡（頭像、暱稱、稱號、玩過的遊戲與最佳成績） ════════
alter table public.pg_profiles add column if not exists avatar text not null default 'pig';
alter table public.pg_profiles add column if not exists title text;

-- 頭像清單（前端對應圖示；改這裡要同步 pg.js 的 AVATARS）
create or replace function public.pg_avatars() returns text[] language sql immutable as $$
  select array['pig','cat','dog','fox','bear','panda','frog','chick','rabbit','tiger','koala','monkey','octopus','ghost','robot','alien']
$$;

-- 已解鎖的稱號：玩過幾款（pg_scores 有成績的遊戲數）、有沒有小豬鎮角色
create or replace function public.pg_titles(u uuid) returns text[]
language plpgsql stable security definer set search_path = public as $$
declare n int; t text[] := '{}';
begin
  select count(distinct game) into n from pg_scores where device = u::text;
  if n >= 1 then t := t || '新手玩家'::text; end if;
  if n >= 3 then t := t || '好奇寶寶'::text; end if;
  if n >= 10 then t := t || '遊戲通'::text; end if;
  if n >= 25 then t := t || '機台收藏家'::text; end if;
  if n >= 50 then t := t || 'Playground 傳說'::text; end if;
  if exists (select 1 from pg_town_links where user_id = u) then t := t || '小豬鎮民'::text; end if;
  return t;
end $$;
revoke all on function public.pg_titles(uuid) from public, anon, authenticated;

-- 玩家卡內容（不含帳號 id、信箱）
create or replace function public.pg_card_of(u uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'nick', p.nick, 'tag', p.tag, 'avatar', p.avatar,
    'title', case when p.title = any(pg_titles(u)) then p.title end,
    'since', (p.created_at at time zone 'Asia/Taipei')::date,
    'towns', (select count(*) from pg_town_links where user_id = u),
    'games', coalesce((select json_agg(x order by x.plays desc, x.game) from (
       select s.game, case when g.low_better then min(s.score) else max(s.score) end as best, g.low_better as low,
              sum(s.plays)::int as plays, count(*)::int as days
       from pg_scores s join pg_games g on g.game = s.game
       where s.device = u::text and not s.hidden group by s.game, g.low_better) x), '[]'::json))
  from pg_profiles p where p.user_id = u
$$;
revoke all on function public.pg_card_of(uuid) from public, anon, authenticated;

-- 我的帳號（取代階段一版：順便建立 profile，附玩家卡與可選稱號）
create or replace function public.pg_whoami() returns json
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid();
begin
  if u is null then return null; end if;
  insert into pg_profiles(user_id) values (u) on conflict do nothing;
  if to_regprocedure('public.pg_ach_check(uuid)') is not null then perform pg_ach_check(u); end if;
  return json_build_object(
    'uid', u,
    'anon', coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false),
    'nick', (select nick from pg_profiles where user_id = u),
    'tag', (select tag from pg_profiles where user_id = u),
    'devices', (select count(*) from pg_devices where user_id = u),
    'towns', coalesce((select json_agg(json_build_object('town', t.name, 'name', r.name) order by l.created_at)
      from pg_town_links l join town_residents r on r.id = l.resident_id join town_towns t on t.id = r.town_id
      where l.user_id = u), '[]'::json),
    'card', pg_card_of(u),
    'titles', to_json(pg_titles(u)),
    'avatars', to_json(pg_avatars() || coalesce((select array_agg(o.item order by s.ord) from pg_owned o join pg_shop s on s.item = o.item where o.user_id = u and s.kind = 'avatar'), '{}')),
    'candy', (select coalesce(sum(delta),0) from pg_candy where user_id = u),
    'eggs', coalesce((select json_agg(code) from pg_eggs e where e.user_id = u), '[]'::json));
end $$;

-- 改玩家卡：暱稱（同步到排行榜上我的名字）、頭像、稱號（只能選已解鎖的；空字串＝不顯示）
create or replace function public.pg_profile_set(p_nick text default null, p_avatar text default null, p_title text default null) returns json
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception '請先登入'; end if;
  insert into pg_profiles(user_id) values (u) on conflict do nothing;
  if p_nick is not null then
    p_nick := btrim(p_nick);
    if p_nick = '' or char_length(p_nick) > 12 then raise exception '暱稱要 1～12 字'; end if;
    if has_bad_words(p_nick) then raise exception '暱稱有不雅字，換一個'; end if;
    update pg_profiles set nick = p_nick, updated_at = now() where user_id = u;
    update pg_scores set name = p_nick where device = u::text and name <> p_nick;
  end if;
  if p_avatar is not null then
    if not pg_avatar_ok(u, p_avatar) then raise exception '沒有這個頭像'; end if;
    update pg_profiles set avatar = p_avatar, updated_at = now() where user_id = u;
  end if;
  if p_title is not null then
    if p_title <> '' and not p_title = any(pg_titles(u)) then raise exception '這個稱號還沒解鎖'; end if;
    update pg_profiles set title = nullif(p_title, ''), updated_at = now() where user_id = u;
  end if;
  return pg_card_of(u);
end $$;

-- 排行榜點名字看玩家卡：用 pg_board 回的 k（md5(game||device)）找人；沒有帳號的回 guest
create or replace function public.pg_card(p_game text, p_key text) returns json
language plpgsql stable security definer set search_path = public as $$
declare d text; nm text; u uuid;
begin
  select device, name into d, nm from pg_scores where game = p_game and md5(p_game || device) = p_key and not hidden limit 1;
  if d is null then return null; end if;
  if d ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    u := d::uuid;
    if exists (select 1 from pg_profiles where user_id = u) then return pg_card_of(u); end if;
  end if;
  return json_build_object('nick', nm, 'guest', true);
end $$;

revoke all on function public.pg_whoami(), public.pg_profile_set(text,text,text), public.pg_card(text,text) from public, anon;
grant execute on function public.pg_whoami(), public.pg_profile_set(text,text,text) to authenticated;
grant execute on function public.pg_card(text,text) to anon, authenticated;


-- ════════ 階段三：糖果（全站共用貨幣）、成就、商店 ════════
-- 賺法（都在伺服器算，只有登入帳號的分數算）：
--   每送一局 +3，每款每天最多 30；第一次玩某款 +10；破自己這款的歷史最佳 +5（每款每天一次）；成就另給
-- 花法：商店的限定頭像、稱號（小豬鎮宇宙限定裝飾 kind='town' 之後接上小豬鎮再上架；沒有數值效果、不能賣、不能換小豬鎮的錢）
create table if not exists public.pg_candy (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  delta int not null,
  reason text not null,            -- play／first／best／ach:<code>／buy:<item>
  game text, day date, at timestamptz not null default now());
create index if not exists pg_candy_u on public.pg_candy(user_id, game, day);
create table if not exists public.pg_ach (
  user_id uuid not null references auth.users(id) on delete cascade,
  code text not null, at timestamptz not null default now(), primary key (user_id, code));
create table if not exists public.pg_shop (
  item text primary key, kind text not null check (kind in ('avatar','title','town')),
  name text not null, icon text not null, price int not null check (price > 0), ord int not null default 0);
create table if not exists public.pg_owned (
  user_id uuid not null references auth.users(id) on delete cascade,
  item text not null references public.pg_shop(item), at timestamptz not null default now(), primary key (user_id, item));
alter table public.pg_candy enable row level security;
alter table public.pg_ach enable row level security;
alter table public.pg_shop enable row level security;
alter table public.pg_owned enable row level security;

insert into public.pg_shop(item, kind, name, icon, price, ord) values
  ('av_unicorn','avatar','獨角獸','🦄',120,1),('av_dragon','avatar','小龍','🐲',200,2),('av_whale','avatar','鯨魚','🐳',120,3),
  ('av_dino','avatar','恐龍','🦖',150,4),('av_penguin','avatar','企鵝','🐧',80,5),('av_owl','avatar','貓頭鷹','🦉',80,6),
  ('av_boba','avatar','珍奶','🧋',100,7),('av_crown','avatar','皇冠','👑',500,8),
  ('tt_sweet','title','螞蟻人','🍬',60,10),('tt_night','title','夜市之王','🏮',150,11),('tt_owl','title','夜貓子','🌙',100,12),('tt_lucky','title','歐皇','🍀',300,13),
  ('ucandy','town','糖果罐','🍭',150,20),('uneon','town','霓虹招牌','💡',300,21),('uarcade','town','迷你機台','🕹️',400,22),('utrophy','town','宇宙獎盃','🏆',800,23)
on conflict (item) do update set name = excluded.name, icon = excluded.icon, price = excluded.price, ord = excluded.ord, kind = excluded.kind;

-- 成就表（code, 名稱, 說明, 獎勵）：改這裡就好
create or replace function public.pg_ach_list() returns table(code text, name text, info text, reward int)
language sql immutable as $$ values
  ('g1','新手玩家','玩一款有排行榜的遊戲',10),('g3','好奇寶寶','玩過 3 款',20),('g10','遊戲通','玩過 10 款',50),
  ('g25','機台收藏家','玩過 25 款',100),('g50','Playground 傳說','玩過 50 款',300),
  ('d3','常客','3 天都有來玩',20),('d7','一週報到','7 天都有來玩',60),('d30','老鄰居','30 天都有來玩',300),
  ('p100','手不停','總共送出 100 局',80),('town','小豬鎮民','把小豬鎮角色綁到帳號',30)
$$;

create or replace function public.pg_balance(u uuid) returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(delta), 0)::int from pg_candy where user_id = u $$;
revoke all on function public.pg_balance(uuid) from public, anon, authenticated;

-- 檢查並發成就（每個只發一次）；回傳這次新拿到的
create or replace function public.pg_ach_check(u uuid) returns text[]
language plpgsql security definer set search_path = public as $$
declare ng int; nd int; np int; got text[] := '{}'; a record; ok boolean;
begin
  select count(distinct game), count(distinct day), coalesce(sum(plays),0) into ng, nd, np from pg_scores where device = u::text;
  for a in select * from pg_ach_list() loop
    ok := case a.code when 'g1' then ng >= 1 when 'g3' then ng >= 3 when 'g10' then ng >= 10 when 'g25' then ng >= 25 when 'g50' then ng >= 50
      when 'd3' then nd >= 3 when 'd7' then nd >= 7 when 'd30' then nd >= 30 when 'p100' then np >= 100
      when 'town' then exists (select 1 from pg_town_links where user_id = u) else false end;
    if ok then
      insert into pg_ach(user_id, code) values (u, a.code) on conflict do nothing;
      if found then
        insert into pg_candy(user_id, delta, reason) values (u, a.reward, 'ach:' || a.code);
        got := got || a.code;
      end if;
    end if;
  end loop;
  return got;
end $$;
revoke all on function public.pg_ach_check(uuid) from public, anon, authenticated;

-- 送分觸發：pg_submit 寫入 pg_scores 後發糖果（舊裝置編號、沒有帳號的不發；搬舊紀錄不發）
create or replace function public.pg_candy_on_score() returns trigger
language plpgsql security definer set search_path = public as $$
declare u uuid; lb boolean; got int; prev bigint; plays int;
begin
  if current_setting('pg.nocandy', true) = '1' then return new; end if;
  if new.device !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return new; end if;
  u := new.device::uuid;
  if not exists (select 1 from auth.users where id = u) then return new; end if;
  plays := case when tg_op = 'INSERT' then 1 else new.plays - old.plays end;
  if plays <= 0 then return new; end if;
  -- 每局 +3，每款每天最多 30
  select coalesce(sum(delta),0) into got from pg_candy where user_id = u and game = new.game and day = new.day and reason = 'play';
  if got < 30 then insert into pg_candy(user_id, delta, reason, game, day) values (u, least(3, 30 - got), 'play', new.game, new.day); end if;
  -- 第一次玩這款
  if tg_op = 'INSERT' and not exists (select 1 from pg_scores where game = new.game and device = new.device and id <> new.id)
     and not exists (select 1 from pg_candy where user_id = u and game = new.game and reason = 'first') then
    insert into pg_candy(user_id, delta, reason, game, day) values (u, 10, 'first', new.game, new.day);
  elsif tg_op = 'INSERT' or new.updated_at <> old.updated_at then
    -- 破這款的歷史最佳（不含今天），每款每天一次
    select low_better into lb from pg_games where game = new.game;
    select case when lb then min(score) else max(score) end into prev from pg_scores where game = new.game and device = new.device and day <> new.day;
    if prev is not null and (case when lb then new.score < prev else new.score > prev end)
       and not exists (select 1 from pg_candy where user_id = u and game = new.game and day = new.day and reason = 'best') then
      insert into pg_candy(user_id, delta, reason, game, day) values (u, 5, 'best', new.game, new.day);
    end if;
  end if;
  perform pg_ach_check(u);
  return new;
end $$;
drop trigger if exists pg_candy_on_score on public.pg_scores;
create trigger pg_candy_on_score after insert or update of plays on public.pg_scores
  for each row execute function public.pg_candy_on_score();

-- 我的錢包：餘額、今天各款已賺、成就（全部列出，拿到的有時間）、商店與已擁有
create or replace function public.pg_wallet() returns json
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid();
begin
  if u is null then return null; end if;
  perform pg_ach_check(u);
  return json_build_object(
    'candy', pg_balance(u),
    'today', coalesce((select sum(delta) from pg_candy where user_id = u and delta > 0 and at >= (pg_today()::timestamp at time zone 'Asia/Taipei')), 0),
    'ach', (select json_agg(json_build_object('code', l.code, 'name', l.name, 'info', l.info, 'reward', l.reward, 'at', a.at) order by a.at nulls last, l.code)
            from pg_ach_list() l left join pg_ach a on a.user_id = u and a.code = l.code),
    'shop', (select json_agg(json_build_object('item', s.item, 'kind', s.kind, 'name', s.name, 'icon', s.icon, 'price', s.price, 'own', o.item is not null) order by s.ord)
             from pg_shop s left join pg_owned o on o.user_id = u and o.item = s.item),
    'log', (select json_agg(x) from (select delta, reason, game, at from pg_candy where user_id = u order by id desc limit 20) x));
end $$;

-- 買東西：扣糖果（不夠就擋）、每樣只能買一次
create or replace function public.pg_buy(p_item text) returns json
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); it pg_shop; bal int;
begin
  if u is null then raise exception '請先登入'; end if;
  perform pg_advisory_xact_lock(hashtext('pg_buy' || u::text));
  select * into it from pg_shop where item = p_item;
  if not found then raise exception '沒有這個商品'; end if;
  if exists (select 1 from pg_owned where user_id = u and item = p_item) then raise exception '已經有了'; end if;
  if it.kind = 'town' and not exists (select 1 from pg_town_links where user_id = u) then raise exception '要先在這台裝置登入小豬鎮，角色綁到帳號後才能買'; end if;
  bal := pg_balance(u);
  if bal < it.price then raise exception '糖果不夠（還差 % 顆）', it.price - bal; end if;
  insert into pg_candy(user_id, delta, reason) values (u, -it.price, 'buy:' || p_item);
  insert into pg_owned(user_id, item) values (u, p_item);
  if it.kind = 'town' then perform pg_town_grant(u); end if;
  return json_build_object('ok', true, 'candy', bal - it.price);
end $$;

-- 頭像／稱號：基本 16 個＋買到的；稱號：成就名稱＋買到的
create or replace function public.pg_avatar_ok(u uuid, a text) returns boolean language sql stable security definer set search_path = public as $$
  select a = any(pg_avatars()) or exists (select 1 from pg_owned o join pg_shop s on s.item = o.item where o.user_id = u and s.kind = 'avatar' and s.item = a) $$;
revoke all on function public.pg_avatar_ok(uuid,text) from public, anon, authenticated;
create or replace function public.pg_titles(u uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(t order by o), '{}') from (
    select l.name t, 1 o from pg_ach a join pg_ach_list() l on l.code = a.code where a.user_id = u
    union all select s.name, 2 from pg_owned o join pg_shop s on s.item = o.item where o.user_id = u and s.kind = 'title') x $$;
revoke all on function public.pg_titles(uuid) from public, anon, authenticated;

revoke all on function public.pg_wallet(), public.pg_buy(text) from public, anon;
grant execute on function public.pg_wallet(), public.pg_buy(text) to authenticated;

-- ════════ 彩蛋：遊戲間的小驚喜（前端回報，無法驗證，所以只給稱號、不給糖果） ════════
create table if not exists public.pg_eggs (
  user_id uuid not null references auth.users(id) on delete cascade,
  code text not null, at timestamptz not null default now(), primary key (user_id, code));
alter table public.pg_eggs enable row level security;
-- 彩蛋清單（code, 稱號）：改這裡就好
create or replace function public.pg_egg_list() returns table(code text, title text)
language sql immutable as $$ values ('bento','便當獵人'), ('goldfish','金魚達人'), ('zombie','菜園入侵者') $$;
create or replace function public.pg_egg(p_code text) returns json
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); t text;
begin
  if u is null then return null; end if;
  select l.title into t from pg_egg_list() l where l.code = p_code;
  if t is null then raise exception '沒有這個彩蛋'; end if;
  insert into pg_eggs(user_id, code) values (u, p_code) on conflict do nothing;
  return json_build_object('ok', true, 'title', t);
end $$;
revoke all on function public.pg_egg(text) from public, anon;
grant execute on function public.pg_egg(text) to authenticated;
-- 稱號＝成就名＋買的＋彩蛋
create or replace function public.pg_titles(u uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(t order by o), '{}') from (
    select l.name t, 1 o from pg_ach a join pg_ach_list() l on l.code = a.code where a.user_id = u
    union all select s.name, 2 from pg_owned o join pg_shop s on s.item = o.item where o.user_id = u and s.kind = 'title'
    union all select l.title, 3 from pg_eggs e join pg_egg_list() l on l.code = e.code where e.user_id = u) x $$;
revoke all on function public.pg_titles(uuid) from public, anon, authenticated;

-- ════════ 小豬鎮宇宙限定裝飾：買了自動放進綁在帳號上的每個小豬鎮角色背包（items.f），用小豬鎮原本的「佈置」擺 ════════
-- 代號只能是小寫英文（town_furn 的格式），不在 town_shop，所以家具行買不到；小豬鎮沒有賣家具的指令
create or replace function public.pg_town_grant(u uuid) returns int
language plpgsql security definer set search_path = public as $$
declare codes jsonb; n int := 0; rr record; add jsonb;
begin
  select coalesce(jsonb_agg(o.item), '[]'::jsonb) into codes from pg_owned o join pg_shop s on s.item = o.item where o.user_id = u and s.kind = 'town';
  if jsonb_array_length(codes) = 0 then return 0; end if;
  for rr in select r.id, r.items from town_residents r join pg_town_links l on l.resident_id = r.id where l.user_id = u loop
    add := coalesce((select jsonb_agg(c) from jsonb_array_elements(codes) c where not (coalesce(rr.items->'f','[]'::jsonb) @> jsonb_build_array(c))), '[]'::jsonb);
    if jsonb_array_length(add) > 0 then
      update town_residents set items = jsonb_set(coalesce(items,'{}'::jsonb), '{f}', coalesce(items->'f','[]'::jsonb) || add, true) where id = rr.id;
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;
revoke all on function public.pg_town_grant(uuid) from public, anon, authenticated;
