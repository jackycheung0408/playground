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
    'avatars', to_json(pg_avatars()));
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
    if not p_avatar = any(pg_avatars()) then raise exception '沒有這個頭像'; end if;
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
