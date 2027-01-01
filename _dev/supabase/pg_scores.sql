-- Playground 全站共用排行榜（可重複執行）
-- 一張 pg_scores（每款遊戲 × 每天 × 每台裝置一列，只留最佳）＋ pg_games 設定表（分數範圍、高分好或低分好）。
-- 前端只能呼叫 pg_submit／pg_board／pg_report；表不可公開讀寫、不回傳 device。
-- 日期由伺服器用台灣時間決定；限制頻率；擋髒話；不同裝置檢舉 3 次自動隱藏（該裝置在該遊戲的所有列都隱藏）。
-- has_bad_words 與 gf_daily.sql 共用（內容相同）。

create or replace function public.has_bad_words(t text) returns boolean language sql immutable as $$
  select coalesce(lower(t),'') ~ '(fuck|shit|bitch|cunt|nigg|幹你|操你|靠北|雞掰|機掰|三小|王八蛋|去死|婊子|垃圾人|智障)'
$$;

create table if not exists public.pg_games (
  game text primary key check (game ~ '^[a-z][a-z0-9_]{1,19}$'),
  min_score bigint not null default 0,
  max_score bigint not null,
  low_better boolean not null default false,   -- true：越低越好（步數、秒數）
  min_gap_sec int not null default 10          -- 同裝置兩次送分最少間隔（擋連發）
);

create table if not exists public.pg_scores (
  id bigint generated always as identity primary key,
  game text not null references public.pg_games(game) on delete cascade,
  day date not null,
  device text not null check (char_length(device) between 8 and 40),
  name text not null check (char_length(name) between 1 and 12),
  score bigint not null,
  extra jsonb check (extra is null or (jsonb_typeof(extra) = 'object' and octet_length(extra::text) <= 400)),  -- 舊榜的附加欄位（魚數、秒數…），榜上原樣回傳
  reports int not null default 0,
  hidden boolean not null default false,
  plays int not null default 1,
  updated_at timestamptz not null default now(),  -- 拿到這個最佳分的時間（同分先到先贏）
  last_at timestamptz not null default now(),     -- 最後一次送分（擋連發）
  unique (game, day, device)
);
create index if not exists pg_scores_day on public.pg_scores (game, day, score) where not hidden;
create index if not exists pg_scores_dev on public.pg_scores (game, device);

create table if not exists public.pg_reports (
  game text not null,
  target text not null,   -- 被檢舉的裝置
  device text not null check (char_length(device) between 8 and 40),
  created_at timestamptz not null default now(),
  primary key (game, target, device)
);

alter table public.pg_games enable row level security;
alter table public.pg_scores enable row level security;
alter table public.pg_reports enable row level security;
revoke all on public.pg_games, public.pg_scores, public.pg_reports from anon, authenticated;

create or replace function public.pg_today() returns date language sql stable as $$
  select (now() at time zone 'Asia/Taipei')::date
$$;

-- 送出：回傳 {res:'best'|'kept', rank, total}
drop function if exists public.pg_submit(text,text,text,int);
create or replace function public.pg_submit(p_game text, p_device text, p_name text, p_score bigint, p_extra jsonb default null)
returns json language plpgsql security definer set search_path = public as $$
declare d date := pg_today(); cfg pg_games; old pg_scores; res text; better boolean;
begin
  p_device := pg_me(p_device);   -- 全站帳號（_dev/supabase/pg_account.sql）：有登入就用帳號 id
  select * into cfg from pg_games where game = p_game;
  if not found then raise exception 'bad game'; end if;
  if char_length(coalesce(p_device,'')) not between 8 and 40 then raise exception 'bad device'; end if;
  p_name := btrim(coalesce(p_name,''));
  if p_name = '' or char_length(p_name) > 12 then raise exception 'bad name'; end if;
  if has_bad_words(p_name) then raise exception 'bad words'; end if;
  if p_extra is not null and (jsonb_typeof(p_extra) <> 'object' or octet_length(p_extra::text) > 400) then raise exception 'bad extra'; end if;
  if p_score is null or p_score < cfg.min_score or p_score > cfg.max_score then raise exception 'bad score'; end if;
  if (select count(*) from pg_scores where last_at > now() - interval '1 minute') >= 120 then raise exception 'busy'; end if;
  select * into old from pg_scores where game = p_game and day = d and device = p_device;
  if found then
    if old.last_at > now() - make_interval(secs => cfg.min_gap_sec) then raise exception 'too fast'; end if;
    better := case when cfg.low_better then p_score < old.score else p_score > old.score end;
    if better then
      update pg_scores set name = p_name, score = p_score, extra = p_extra, plays = plays + 1, updated_at = now(), last_at = now() where id = old.id;
      res := 'best';
    else
      update pg_scores set name = p_name, plays = plays + 1, last_at = now() where id = old.id;
      res := 'kept';
    end if;
  else
    insert into pg_scores(game, day, device, name, score, extra) values (p_game, d, p_device, p_name, p_score, p_extra);
    -- 被隱藏過的裝置，新列也隱藏
    update pg_scores set hidden = true where game = p_game and day = d and device = p_device
      and exists (select 1 from pg_scores h where h.game = p_game and h.device = p_device and h.hidden);
    res := 'best';
  end if;
  -- 同名字全部更新（總榜顯示最新暱稱）
  update pg_scores set name = p_name where game = p_game and device = p_device and name <> p_name;
  return json_build_object('res', res);
end $$;

-- 排行榜：p_scope = 'day'（今天）、'week'（本週，週一起）或 'all'（每台裝置歷史最佳）；前 30 名＋我的名次＋總人數；不回傳 device
create or replace function public.pg_board(p_game text, p_device text, p_scope text default 'day')
returns json language plpgsql stable security definer set search_path = public as $$
declare lb boolean; r json;
begin
  p_device := pg_me(p_device);
  select low_better into lb from pg_games where game = p_game;
  if not found then raise exception 'bad game'; end if;
  with base as (
    select distinct on (device) device, name, score, extra, updated_at
    from pg_scores
    where game = p_game and not hidden and (p_scope = 'all' or (p_scope = 'week' and day >= date_trunc('week', pg_today())::date) or day = pg_today())
    order by device, case when lb then score else -score end, updated_at
  ), t as (
    select md5(p_game || device) as k, name, score, extra, device = p_device as me,
           rank() over (order by case when lb then score else -score end, updated_at) as rk
    from base
  )
  select json_build_object(
    'day', pg_today(), 'scope', p_scope, 'low', lb,
    'top', coalesce((select json_agg(coalesce(x.extra, '{}'::jsonb) || jsonb_build_object('k', x.k, 'name', x.name, 'score', x.score, 'me', x.me, 'rk', x.rk) order by x.rk) from t x where x.rk <= 30), '[]'::json),
    'mine', (select coalesce(x.extra, '{}'::jsonb) || jsonb_build_object('k', x.k, 'name', x.name, 'score', x.score, 'me', x.me, 'rk', x.rk) from t x where x.me limit 1),
    'total', (select count(*) from t),
    'yesterday', (select coalesce(y.extra, '{}'::jsonb) || jsonb_build_object('name', y.name, 'score', y.score) from pg_scores y
                  where y.game = p_game and y.day = pg_today() - 1 and not y.hidden order by case when lb then y.score else -y.score end, y.updated_at limit 1)
  ) into r;
  return r;
end $$;

-- 檢舉：p_key 是 pg_board 回的 k（md5(game||device)）；每台裝置算一次，3 台檢舉就把那台裝置在這款遊戲的成績全部隱藏
create or replace function public.pg_report(p_game text, p_key text, p_device text) returns void
language plpgsql security definer set search_path = public as $$
declare tgt text; n int;
begin
  p_device := pg_me(p_device);
  if char_length(coalesce(p_device,'')) not between 8 and 40 then return; end if;
  select device into tgt from pg_scores where game = p_game and md5(p_game || device) = p_key limit 1;
  if tgt is null or tgt = p_device then return; end if;
  insert into pg_reports(game, target, device) values (p_game, tgt, p_device) on conflict do nothing;
  if found then
    select count(*) into n from pg_reports where game = p_game and target = tgt;
    update pg_scores set reports = n, hidden = hidden or n >= 3 where game = p_game and device = tgt;
  end if;
end $$;

revoke all on function public.pg_submit(text,text,text,bigint,jsonb), public.pg_board(text,text,text), public.pg_report(text,text,text) from public;
grant execute on function public.pg_submit(text,text,text,bigint,jsonb), public.pg_board(text,text,text), public.pg_report(text,text,text) to anon, authenticated;

-- 每款遊戲的設定（上限＝測試／機器人跑出的最高分再留餘裕；改這裡後重跑本檔即可）
insert into public.pg_games(game, min_score, max_score, low_better, min_gap_sec) values
  ('pool',     0,    500, false, 20),   -- 今天打贏電腦：每勝 (難度+1) 分，累計
  ('balloon',  0,  10000, false, 10),   -- 今日挑戰命中率 ×100（萬分比）
  ('unbox',    0,   3000, false, 10),
  ('metro',    0,   3000, false, 10),
  ('scrape',   0,    100, false, 10),
  ('shrimp',   0,  20000, false, 10),
  ('scooter',  0, 200000, false, 10),
  ('shake',    0,   9000, false, 10),   -- 連做 3 杯總分
  ('apple',    0,  20000, false, 10),   -- 分數×10（原本有一位小數）

  ('trash',    0,  20000, false, 10),
  ('wash',     0,  39999, false, 10),   -- 星數×10000 −（秒數×10）
  ('film',     0,  20000, false, 10),   -- 主榜＝連續接單累計（每支最多 100）
  ('ring',     0,   1000, false, 10),
  ('pancake',  0,  20000, false, 10),
  ('ear',      0,  50000, false, 10),   -- 主榜＝開店營業累計
  ('mosquito', 0, 200000, false, 10),   -- 主榜＝連續守夜累計
  ('price',    0,    500, false, 10),
  ('wire',     1,    500, false, 10),   -- 連解 3 分鐘的星星總數，越多越好
  ('joss',     0,  20000, false, 10),
  -- 原本有自己榜的遊戲（上限沿用舊 SQL 的 check）
  ('pore',      0,     6000, false, 10),
  ('bento',   100,     3000, false, 10),
  ('goldfish',  0,    60000, false, 10),
  ('boba', -200000, 50000000, false, 10),  -- 一季資產；榜用 week／all
  ('chunlian',  0,      400, false, 10),
  ('zombie',    0, 50000000, false, 10),  -- 無盡模式，只看 all
  ('golf',  90000,   909999, true,  10),  -- 九洞總桿×10000＋總秒數（今日一洞在 golf_d）
  ('claw',      0, 10000000000, false, 10),  -- 總資產，只看 all
  ('dishes',    0,    60000, false, 10),
  ('scratch',   0,   300000, false, 10),
  ('onestroke', 5000, 3600000, true, 10), -- 毫秒，越少越好（自由挑戰）
  ('onestroke_d', 5000, 3600000, true, 10), -- 今日三關
  ('eggcake',   0,    60000, false, 10),
  ('breakfast', 0,    12000, false, 10),  -- 沿用 bf_daily 上限
  ('zongzi',    0,     1000, false, 10),  -- 一串 10 顆 × 100
  ('stirfry',   0,    30000, false, 10),   -- 一晚營收（記對機器人約 9500）
  ('pachi',     0,    20000, false, 10),  -- 60 秒彈珠，好手約 7000
  ('parking',   1,      200, false, 10),   -- 限時連解題數，越多越好（今日題見 parking_d）
  ('yuelao',    3,       99, true,  10),  -- 擲幾次連三聖筊，越少越好
  ('restock',   0,     5000, false, 10),  -- 60 秒補貨分數
  ('ktv',       0,    20000, false, 10)   -- 今日點播分數（滿分約 1.1 萬）
  ,('lineup',   1,     1100, false, 10)   -- 挑戰模式陣容戰力（11 人 × 最高 99）
  ,('tiltmaze', 1,      200, false, 10)   -- 限時連解題數，越多越好（今日題見 tiltmaze_d）
  ,('parade',    0,   100000, false, 10)   -- 塔防 15 波，過關約 6 萬
  ,('drumfight', 0,    30000, false, 10)   -- 一局遶境，全中約 1.5 萬
  ,('go9',       50,   36000, true,  10)   -- 今日 3 題總秒數×10（含罰秒），越少越好
  ,('betel',     0,    30000, false, 10)   -- 一晚營收，記住暗號的機器人約 4700
  ,('snakeevo', 100000, 9999999, false, 10)   -- 層數×10萬＋分數
  ,('sudoku', 1,      200, false, 10)   -- 限時連解題數，越多越好（今日題見 sudoku_d）
  ,('gemrpg',    0,    30000, false, 10)   -- 一局：通過層×1000＋通關 3000＋剩血×20
  ,('drawline', 1,      200, false, 10)   -- 限時連解題數，越多越好（今日題見 drawline_d）
  ,('iceslide',  1,      200, false, 10)   -- 限時連解題數，越多越好（今日題見 iceslide_d）
  ,('circuit',   1,      200, false, 10)   -- 限時連解題數，越多越好（今日題見 circuit_d）
  ,('battleship', 5,       99, true,  30)   -- 打贏困難 AI 用的手數，越少越好
  ,('tiaoqi',    10,     300, true,  30)   -- 2 人局打贏困難 AI 的手數，越少越好
  ,('parkour',     10, 200000, false, 10)   -- 今日地圖跑的公尺數，越遠越好
  ,('xiangqi',     3,     500, true,  60)   -- 打贏大師 AI 用的手數，越少越好
  ,('gomoku',    5,      113, true,  30)   -- 打贏困難 AI 用的手數（沒悔棋），越少越好
  ,('wordchain',   1,      200, false, 10)   -- 限時連解題數，越多越好（今日題見 wordchain_d）
  ,('wordblock',   0, 9999999, false, 20)   -- 無盡模式得分，越高越好
  ,('origami',  1,      200, false, 10)   -- 限時連解題數，越多越好（今日題見 origami_d）
  ,('dungeonlord', 0, 3000000, false, 30)   -- 一局：擊殺分＋波數×100＋每波剩血×20，機器人平均約 18 萬
  ,('reversi',   2,       64, false, 30)   -- 打贏大師 AI 的子數差（沒悔棋），越多越好
  ,('cardtower',   1,   3000, false, 60)   -- 小吃爬塔一局分數，越高越好
  ,('cardtower_d', 1,   3000, false, 60)   -- 小吃爬塔今日固定種子一局分數
  ,('circuit_d', 1,      999, true,  10) -- 小榜： 每日一題旋轉步數，越少越好
  ,('drawline_d', 10000, 99999, true,  10) -- 小榜： 每日一關：筆數×10000＋墨水，越少越好
  ,('iceslide_d', 1,      200, true,  10) -- 小榜： 每日一題步數，越少越好
  ,('origami_d', 1000,  30999, true,  10) -- 小榜： 每日一題：折數×1000＋秒數（≤999），越少越好
  ,('parking_d', 1,      500, true,  10) -- 小榜： 步數，越少越好
  ,('sudoku_d', 30, 36000, true, 10) -- 小榜： 秒數，越少越好
  ,('tiltmaze_d', 2000,  900000, true,  10) -- 小榜： 每日一關毫秒，越少越好（機器人約 2 萬）
  ,('wordchain_d', 0,    999, false, 10) -- 小榜： 今日起始詞連續接幾個，越多越好
  ,('wordblock_d', 0, 9999999, false, 20) -- 小榜： 今日字序得分，越高越好
  ,('bomber',      1,    200, false, 60)   -- 3 個電腦混戰的連勝場數（每場至少 1 分鐘），越多越好
  -- 雙榜：<id>_d＝每日一題小榜（主榜改成自由／無盡模式），上下限通常跟主榜一樣
  ,('goldfish_d',  0,  60000, false, 10)   -- 夜市撈撈樂今日挑戰（主榜 goldfish 改成自由玩）
  ,('apple_d',     0,  20000, false, 10)   -- 一刀削蘋果今日水果（主榜＝自由削隨機水果）
  ,('balloon_d',   0,  10000, false, 10)   -- 夜市射氣球今日命中率×100（主榜改成自由玩票數，上限照舊 10000）
  ,('ear_d',       0,   5000, false, 10)   -- 掏耳朵今日客人（主榜＝開店營業累計）
  ,('film_d',      0,    100, false, 10)   -- 貼膜今日手機（主榜＝連續接單累計）
  ,('metro_d',     0,   3000, false, 10)   -- 捷運今日班車（主榜＝隨機班車）
  ,('mosquito_d',  0,  20000, false, 10)   -- 打蚊子今天這晚（主榜＝連續守夜累計）
  ,('pachi_d',     0,  20000, false, 10)   -- 彈珠台今日這台（主榜＝自由玩）
  ,('pancake_d',   0,  20000, false, 10)   -- 蔥抓餅今日客人（主榜＝自由開攤）
  ,('ring_d',      0,   1000, false, 10)   -- 套圈圈今日攤位（主榜＝自由攤）
  ,('scooter_d',   0, 200000, false, 10)   -- 騎車今日挑戰（主榜＝無盡騎）
  ,('pore_d',      0,    6000, false, 10)   -- 今日題小榜（主榜改自由模式）
  ,('bento_d',    100,    3000, false, 10)   -- 今日題小榜（主榜改自由模式）
  ,('chunlian_d',      0,     400, false, 10)   -- 今日題小榜（主榜改自由模式）
  ,('golf_d',  10001,  109999, true, 10)   -- 今日題小榜（主榜改自由模式）
  ,('golf_f',      1,   20000, false, 20)   -- 高爾夫自由模式榜（主榜是九洞總桿、越少越好，所以另開），越高越好
  ,('scratch_d',      0,  300000, false, 10)   -- 今日題小榜（主榜改自由模式）
  ,('eggcake_d',      0,   60000, false, 10)   -- 今日題小榜（主榜改自由模式）
  ,('dishes_d',      0,   60000, false, 10)   -- 今日題小榜（主榜改自由模式）
  ,('breakfast_d',      0,   12000, false, 10)   -- 今日題小榜（主榜改自由模式）
  ,('betel_d',      0,   30000, false, 10)   -- 今日題小榜（主榜改自由模式）
  ,('towermaze',   1,    999, false, 60)   -- 塔防迷宮無盡模式撐過幾波（每波至少一分鐘），越多越好
  ,('autochess',   100, 99999, false, 30)   -- 廟會自走棋：撐過回合×100＋勝場，越高越好
  ,('autochess_d', 100, 99999, false, 30)   -- 廟會自走棋今日挑戰（全站同一組商店）
  ,('miner', 1, 2000000, false, 30)   -- 黃金礦坑自由模式，越高越好
  ,('stairs', 1, 20000, false, 5)   -- 下樓梯自由模式，越高越好
  ,('volley', 1, 3000, false, 10)   -- 胖胖打排球自由模式，越高越好
  ,('fly', 1, 200000, false, 8)   -- 撞飛阿飛自由模式，越高越好
  ,('snow', 1, 500, false, 10)   -- 雪地大亂戰自由模式，越高越好
  ,('mines', 1, 300000, false, 20)   -- 踩地雷自由模式，越高越好
  ,('bubble', 10, 500000000, false, 20)   -- 彈珠泡泡自由模式，越高越好
  ,('marble', 1, 3000000, false, 20)   -- 石獅射珠自由模式，越高越好
  ,('bigfish', 1, 300000, false, 10)   -- 海底大胃王自由模式，越高越好
  ,('freecell', 1, 2000, false, 30)   -- 新接龍自由模式，越高越好
  ,('hearts', 1, 500, false, 120)   -- 傷心小棧自由模式，越高越好
  ,('brawl', 1, 500000, false, 20)   -- 8+9 小英雄自由模式，越高越好
  ,('tank', 1, 999999, false, 30)   -- 鐵殼小隊自由模式，越高越好
  ,('beans', 10, 3333360, false, 50)   -- 小貓偷魚乾自由模式，越高越好
  ,('blocks', 1, 5000000, false, 10)   -- 拼花磚自由模式，越高越好
  ,('brick', 1, 3000000, false, 10)   -- 敲磚仔自由模式，越高越好
  ,('crates', 10, 2000000, false, 50)   -- 廟口搬供品自由模式，越高越好
  ,('estate', 1, 4000, false, 180)   -- 寶島地產王自由模式，越高越好
  ,('squad',       1, 5000000, false, 20)   -- 上班戰隊自由模式一局分數，越高越好
  ,('siege',       1,    500, false, 30)   -- 無盡模式連勝關數（每關至少半分鐘），越多越好
  ,('siege_d',     1,     20, true,  30)   -- 夜市攻城戰今日關卡：幾回合攻下，越少越好
  ,('scrape_d',    0,    100, false, 10)   -- 黏地板除膠今日地板（主榜改隨機地板）
  ,('shake_d',     0,   3000, false, 10)   -- 珍奶搖搖杯今日訂單（主榜改連做 3 杯）
  ,('shrimp_d',    0,  20000, false, 10)   -- 剝蝦達人今日這盤（主榜改隨便剝）
  ,('trash_d',     0,  20000, false, 10)   -- 追垃圾車今日巷子（主榜改隨便追）
  ,('unbox_d',     0,   3000, false, 10)   -- 拆快遞箱今日包裹（主榜改隨機開箱）
  ,('wash_d',      0,  39999, false, 10)   -- 高壓洗騎樓今日騎樓（星數×10000＋9999−秒數×10）
  ,('wire_d',      1,    500, true,  10)   -- 解耳機線今日的線：步數，越少越好
  ,('stirfry_d',   0,  30000, false, 10)   -- 熱炒店喊菜今日這晚（主榜改自由開一晚）
  ,('restock_d',   0,   5000, false, 10)   -- 便利商店補貨今日這批貨（主榜改隨機）
  ,('ktv_d',       0,  20000, false, 10)   -- KTV 今日點播（主榜改自由點歌）
  ,('drumfight_d', 0,  30000, false, 10)   -- 鑼鼓打妖今日廟會（主榜改自由遶境）
  ,('snakeevo_d', 100000, 9999999, false, 10) -- 蛇的進化今日之塔（主榜改自由爬塔）
  ,('parkour_d',  10, 200000, false, 10)   -- 屋頂跑酷今日地圖（主榜改自由跑）
  ,('parade_d',    0, 100000, false, 10)   -- 陣頭護遶境今日關卡（主榜改自由出陣）
  ,('go9_d',      50,  36000, true,  10)   -- 迷你圍棋今日 3 題（主榜改隨機 3 題）
  ,('price_d',     0,    500, false, 10)   -- 猜多少錢今日 5 題（主榜改無限練習）
on conflict (game) do update set min_score = excluded.min_score, max_score = excluded.max_score,
  low_better = excluded.low_better, min_gap_sec = excluded.min_gap_sec;
