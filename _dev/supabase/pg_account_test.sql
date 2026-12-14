-- 全站帳號回滾實測：接在 pg_account.sql 與 7 款排行榜 SQL 之後，同一個交易執行；結果在錯誤訊息 REPORT（✓ 通過、❌ 失敗），最後整段回滾不留資料。
do $$
declare
  ua uuid := '00000000-0000-4000-8000-00000000aaaa';  -- 訪客 A
  ub uuid := '00000000-0000-4000-8000-00000000bbbb';  -- 有信箱的 B
  uc uuid := '00000000-0000-4000-8000-00000000cccc';  -- 路人 C
  d1 text := 'zzpgtestdev0001'; d2 text := 'zzpgtestdev0002';
  td date := (now() at time zone 'Asia/Taipei')::date;
  rep text := ''; n int; s text; j json; code text; r1 bigint; r2 bigint; r3 bigint; ok boolean;
begin
  insert into auth.users(id, instance_id, aud, role, email, is_anonymous, created_at, updated_at) values
    (ua, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', null, true, now(), now()),
    (ub, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'zz-pg-test@example.com', false, now(), now()),
    (uc, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', null, true, now(), now());
  -- 舊裝置 d1 的紀錄：今天 100、昨天 50；殭屍 500；高爾夫今天 6 桿；足球生涯一筆
  insert into gf_daily(day, device, name, score, fish, gold, big, combo, updated_at) values
    (td, d1, '舊名', 100, 10, 0, 1, 1, now() - interval '1 hour'), (td - 1, d1, '舊名', 50, 5, 0, 1, 1, now() - interval '1 day');
  insert into zb_endless(device, name, score, rounds, kills, jars) values (d1, '舊名', 500, 3, 10, 15);
  insert into golf_daily(day, device, name, strokes, sec, par) values (td, d1, '舊名', 6, 60, 3);
  insert into pg_scores(game, day, device, name, score, updated_at, last_at) values
    ('metro', td, d1, '舊名', 500, now() - interval '1 hour', now() - interval '1 hour'),
    ('wire', td, d1, '舊名', 20, now() - interval '1 hour', now() - interval '1 hour');
  insert into golf_daily(day, device, name, strokes, sec, par) values (td, d2, '別台', 4, 50, 3);

  -- 1. 沒登入：舊行為不變
  perform set_config('request.jwt.claims', '', true);
  rep := rep || case when pg_me(d1) = d1 then ' ✓沒登入用裝置' else ' ❌沒登入用裝置' end;
  ok := false; begin perform pg_me(ub::text); exception when others then ok := true; end;
  rep := rep || case when ok then ' ✓沒登入冒用帳號id被擋' else ' ❌沒登入冒用帳號id被擋' end;
  ok := false; begin perform pg_claim(array[d1]); exception when others then ok := true; end;
  rep := rep || case when ok then ' ✓沒登入不能認領' else ' ❌沒登入不能認領' end;

  -- 2. 訪客 A 登入後送分：存在帳號底下
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated', 'is_anonymous', true)::text, true);
  s := gf_submit(d1, '小明', 200, 10, 0, 1, 1);
  perform pg_submit('metro', d1, '小明', 300, null);
  perform pg_submit('wire', d1, '小明', 15, null);
  rep := rep || case when exists (select 1 from pg_scores where device = ua::text and game = 'metro' and score = 300) then ' ✓共用榜登入存帳號' else ' ❌共用榜登入存帳號' end;
  rep := rep || case when exists (select 1 from gf_daily where device = ua::text and day = td and score = 200) then ' ✓登入送分存帳號' else ' ❌登入送分存帳號' end;
  -- 3. 認領 d1：今天 200 vs 100 留 200、昨天 50 搬過來、殭屍搬過來
  j := pg_claim(array[d1, 'short', ub::text], '小明');
  rep := rep || ' claim=' || j::text;
  select count(*) into n from gf_daily where device = ua::text;
  rep := rep || case when n = 2 and exists (select 1 from gf_daily where device = ua::text and day = td and score = 200)
    and not exists (select 1 from gf_daily where device = d1) then ' ✓同日留高分' else ' ❌同日留高分(n=' || n || ')' end;
  rep := rep || case when exists (select 1 from zb_endless where device = ua::text and score = 500) then ' ✓殭屍搬過來' else ' ❌殭屍搬過來' end;
  rep := rep || case when (select score from pg_scores where device = ua::text and game = 'metro' and day = td) = 500
    and (select score from pg_scores where device = ua::text and game = 'wire' and day = td) = 15
    and not exists (select 1 from pg_scores where device = d1) then ' ✓共用榜高分好留高、低分好留低' else ' ❌共用榜合併 metro=' || coalesce((select score from pg_scores where device = ua::text and game = 'metro' and day = td)::text,'null') || ' wire=' || coalesce((select score from pg_scores where device = ua::text and game = 'wire' and day = td)::text,'null') end;
  rep := rep || case when (select count(*) from pg_devices where user_id = ua) = 1 then ' ✓短碼與帳號id不認領' else ' ❌短碼與帳號id不認領' end;
  rep := rep || case when (select nick from pg_profiles where user_id = ua) = '小明' then ' ✓暱稱帶入' else ' ❌暱稱帶入' end;
  -- 4. 舊客戶端（沒 JWT）送 d1：自動換成 A
  perform set_config('request.jwt.claims', '', true);
  rep := rep || case when pg_me(d1) = ua::text then ' ✓舊客戶端對應帳號' else ' ❌舊客戶端對應帳號' end;
  j := pg_board('metro', d1, 'day');
  rep := rep || case when (j -> 'mine' ->> 'score')::int = 500 then ' ✓舊客戶端共用榜看到自己' else ' ❌舊客戶端共用榜看到自己' end;
  j := gf_board(d1);
  rep := rep || case when (j -> 'mine' ->> 'score')::int = 200 then ' ✓舊客戶端看到自己名次' else ' ❌舊客戶端看到自己名次 ' || coalesce(j ->> 'mine', 'null') end;
  -- 5. 別人（C）認領 d1：不搶
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated', 'is_anonymous', true)::text, true);
  j := pg_claim(array[d1]);
  rep := rep || case when (j ->> 'claimed')::int = 0 and (select user_id from pg_devices where device = d1) = ua then ' ✓別人搶不走裝置' else ' ❌別人搶不走裝置' end;
  -- 6. 高爾夫（桿數少者勝）：A 認領 d2（4 桿）蓋過 A 的 6 桿
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated', 'is_anonymous', true)::text, true);
  perform pg_claim(array[d2]);
  rep := rep || case when (select count(*) from golf_daily where device = ua::text and day = td) = 1
    and (select strokes from golf_daily where device = ua::text and day = td) = 4 then ' ✓高爾夫留少桿' else ' ❌高爾夫留少桿' end;

  -- 7. 小豬鎮：B 有角色 r1（鎮長、一個人住）；另一鎮 r2 是鎮長、r3 是鄰居
  insert into town_towns(id, name, invite) values ('ZZPG1', '帳號測試鎮', 'ZZPGA1'), ('ZZPG2', '帳號測試鎮二', 'ZZPGA2');
  insert into town_residents(town_id, name, money, slot, x, y, place, pin_hash, mayor) values
    ('ZZPG1', '甲', 100, 0, 10, 10, 'plaza', extensions.crypt('key-one-long-random', extensions.gen_salt('bf')), true) returning id into r1;
  insert into town_residents(town_id, name, money, slot, x, y, place, pin_hash, mayor) values
    ('ZZPG2', '乙', 100, 0, 10, 10, 'plaza', extensions.crypt('key-two-long-random', extensions.gen_salt('bf')), true) returning id into r2;
  insert into town_residents(town_id, name, money, slot, x, y, place, pin_hash, mayor) values
    ('ZZPG2', '丙', 100, 1, 10, 10, 'plaza', extensions.crypt('key-three-long-rand', extensions.gen_salt('bf')), false) returning id into r3;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated', 'is_anonymous', false, 'email', 'zz-pg-test@example.com')::text, true);
  rep := rep || case when pg_town_link(r1, 'wrong-key-xxxxxx') = 'bad' then ' ✓錯金鑰不能綁' else ' ❌錯金鑰不能綁' end;
  rep := rep || case when pg_town_link(r1, 'key-one-long-random') = 'ok' and pg_town_link(r2, 'key-two-long-random') = 'ok' then ' ✓金鑰對自動綁' else ' ❌金鑰對自動綁' end;
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated', 'is_anonymous', true)::text, true);
  rep := rep || case when pg_town_link(r1, 'key-one-long-random') = 'other' then ' ✓已綁別人的角色不搶' else ' ❌已綁別人的角色不搶' end;

  -- 8. 合併：A（訪客）拿合併碼 → B 用信箱登入後合併
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  ok := false; begin perform pg_merge_start(); exception when others then ok := true; end;
  rep := rep || case when ok then ' ✓正式帳號不能發合併碼' else ' ❌正式帳號不能發合併碼' end;
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated', 'is_anonymous', true)::text, true);
  code := pg_merge_start();
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  rep := rep || case when (pg_merge('wrongcode') ->> 'ok')::boolean = false then ' ✓錯合併碼' else ' ❌錯合併碼' end;
  j := pg_merge(code);
  rep := rep || ' merge=' || j::text;
  rep := rep || case when (select count(*) from gf_daily where device = ub::text) = 2 and not exists (select 1 from gf_daily where device = ua::text)
    then ' ✓合併搬紀錄' else ' ❌合併搬紀錄' end;
  rep := rep || case when not exists (select 1 from auth.users where id = ua) then ' ✓訪客帳號刪除' else ' ❌訪客帳號刪除' end;
  rep := rep || case when (select user_id from pg_devices where device = d1) = ub and (select nick from pg_profiles where user_id = ub) = '小明'
    then ' ✓裝置與暱稱轉給B' else ' ❌裝置與暱稱轉給B' end;
  rep := rep || case when (pg_merge(code) ->> 'ok')::boolean = false then ' ✓合併碼只能用一次' else ' ❌合併碼只能用一次' end;
  rep := rep || ' whoami=' || pg_whoami()::text;

  -- 8a. 玩家卡（B 有 metro、wire 兩款成績＋兩個小豬鎮角色）
  j := pg_whoami();
  rep := rep || case when (j -> 'titles')::jsonb ? '新手玩家' and (j -> 'titles')::jsonb ? '小豬鎮民' and not ((j -> 'titles')::jsonb ? '好奇寶寶')
    and json_array_length(j -> 'card' -> 'games') = 2 then ' ✓玩家卡稱號與遊戲' else ' ❌玩家卡 ' || (j -> 'titles')::text || (j -> 'card')::text end;
  j := pg_profile_set('阿明', 'fox', '小豬鎮民');
  rep := rep || case when j ->> 'nick' = '阿明' and j ->> 'avatar' = 'fox' and j ->> 'title' = '小豬鎮民'
    and not exists (select 1 from pg_scores where device = ub::text and name <> '阿明') then ' ✓改暱稱頭像稱號並同步榜上名字' else ' ❌改玩家卡 ' || j::text end;
  ok := false; begin perform pg_profile_set(null, null, '機台收藏家'); exception when others then ok := true; end;
  rep := rep || case when ok then ' ✓未解鎖稱號不能選' else ' ❌未解鎖稱號不能選' end;
  ok := false; begin perform pg_profile_set('幹你娘', null, null); exception when others then ok := true; end;
  rep := rep || case when ok then ' ✓髒話暱稱擋下' else ' ❌髒話暱稱擋下' end;
  ok := false; begin perform pg_profile_set(null, 'dragon', null); exception when others then ok := true; end;
  rep := rep || case when ok then ' ✓不在清單的頭像擋下' else ' ❌不在清單的頭像擋下' end;
  perform set_config('request.jwt.claims', '', true);
  j := pg_card('metro', md5('metro' || ub::text));
  rep := rep || case when j ->> 'nick' = '阿明' and j ->> 'avatar' = 'fox' and j::text not like '%' || ub::text || '%' and j::text not like '%@%'
    then ' ✓別人看玩家卡（不露帳號id與信箱）' else ' ❌別人看玩家卡 ' || coalesce(j::text,'null') end;
  insert into pg_scores(game, day, device, name, score) values ('metro', td, 'zzguestdevice01', '路人', 10);
  rep := rep || case when (pg_card('metro', md5('metro' || 'zzguestdevice01')) ->> 'guest')::boolean then ' ✓沒帳號的顯示訪客' else ' ❌沒帳號的顯示訪客' end;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated', 'is_anonymous', false)::text, true);

  -- 8c. 糖果、成就、商店（B 現在是登入狀態）
  rep := rep || case when exists (select 1 from pg_candy where user_id = ub and reason = 'first' and game = 'metro')
    and exists (select 1 from pg_ach a where a.user_id = ub and a.code = 'g1') and exists (select 1 from pg_ach a where a.user_id = ub and a.code = 'town')
    and not exists (select 1 from pg_candy where game = 'gf') then ' ✓送分拿糖、第一次玩、成就' else ' ❌送分拿糖 ' || (select json_agg(x)::text from (select delta, reason, game from pg_candy where user_id = ub) x) end;
  for i in 1..15 loop update pg_scores set plays = plays + 1 where device = ub::text and game = 'metro' and day = td; end loop;
  rep := rep || case when (select sum(delta) from pg_candy where user_id = ub and game = 'metro' and day = td and reason = 'play') = 30 then ' ✓每款每天上限30' else ' ❌每天上限 ' || (select sum(delta) from pg_candy where user_id = ub and game = 'metro' and day = td and reason = 'play')::text end;
  insert into pg_scores(game, day, device, name, score) values ('metro', td - 5, ub::text, '阿明', 800);
  update pg_scores set score = 900, updated_at = now() + interval '1 second', plays = plays + 1 where device = ub::text and game = 'metro' and day = td;
  update pg_scores set score = 950, updated_at = now() + interval '2 second', plays = plays + 1 where device = ub::text and game = 'metro' and day = td;
  rep := rep || case when (select count(*) from pg_candy where user_id = ub and game = 'metro' and day = td and reason = 'best') = 1 then ' ✓破紀錄+5每天一次' else ' ❌破紀錄' end;
  insert into pg_scores(game, day, device, name, score) values ('wire', td, 'zzlegacydev0001', '路人', 30);
  rep := rep || case when not exists (select 1 from pg_candy where game = 'wire' and user_id is null) then ' ✓舊裝置不發糖' else ' ❌舊裝置不發糖' end;
  n := pg_balance(ub);
  ok := false; begin perform pg_buy('av_crown'); exception when others then ok := sqlerrm like '%糖果不夠%'; end;
  rep := rep || case when ok or n >= 500 then ' ✓糖果不夠擋下' else ' ❌糖果不夠擋下' end;
  insert into pg_candy(user_id, delta, reason) values (ub, 1000, 'test');
  j := pg_buy('av_crown');
  rep := rep || case when (j ->> 'candy')::int = n + 500 and exists (select 1 from pg_owned where user_id = ub and item = 'av_crown') then ' ✓購買扣糖' else ' ❌購買 ' || j::text end;
  ok := false; begin perform pg_buy('av_crown'); exception when others then ok := true; end;
  rep := rep || case when ok then ' ✓同樣東西不能買兩次' else ' ❌買兩次' end;
  perform pg_buy('tt_night');
  j := pg_profile_set(null, 'av_crown', '夜市之王');
  rep := rep || case when j ->> 'avatar' = 'av_crown' and j ->> 'title' = '夜市之王' then ' ✓用買的頭像稱號' else ' ❌用買的 ' || j::text end;
  ok := false; begin perform pg_profile_set(null, 'av_dragon', null); exception when others then ok := true; end;
  rep := rep || case when ok then ' ✓沒買的頭像不能用' else ' ❌沒買的頭像不能用' end;
  j := pg_egg('bento');
  perform pg_egg('bento');
  rep := rep || case when j ->> 'title' = '便當獵人' and '便當獵人' = any(pg_titles(ub)) and (select count(*) from pg_eggs e where e.user_id = ub) = 1 and (pg_whoami() -> 'eggs')::jsonb ? 'bento' then ' ✓彩蛋稱號' else ' ❌彩蛋 ' || coalesce(j::text,'null') end;
  ok := false; begin perform pg_egg('nope'); exception when others then ok := true; end;
  rep := rep || case when ok then ' ✓假彩蛋擋下' else ' ❌假彩蛋擋下' end;
  perform pg_buy('ucandy');
  rep := rep || case when (select count(*) from town_residents r join pg_town_links l on l.resident_id = r.id where l.user_id = ub and r.items->'f' ? 'ucandy') = 2 then ' ✓限定裝飾放進兩個角色背包' else ' ❌限定裝飾 ' || coalesce((select json_agg(r.items->'f')::text from town_residents r join pg_town_links l on l.resident_id = r.id where l.user_id = ub),'') end;
  perform pg_town_grant(ub);
  rep := rep || case when not exists (select 1 from town_residents r join pg_town_links l on l.resident_id = r.id where l.user_id = ub
      and (select count(*) from jsonb_array_elements_text(r.items->'f')) <> (select count(distinct e) from jsonb_array_elements_text(r.items->'f') e)) then ' ✓重發不重複' else ' ❌重發重複' end;
  ok := not exists (select 1 from town_shop ts where to_jsonb(ts)::text like '%ucandy%');
  rep := rep || case when ok then ' ✓家具行買不到限定裝飾' else ' ❌家具行買得到' end;
  j := pg_wallet();
  rep := rep || case when (j ->> 'candy')::int = pg_balance(ub) and json_array_length(j -> 'shop') >= 16 and json_array_length(j -> 'ach') = 10 then ' ✓錢包' else ' ❌錢包 ' || left(j::text, 200) end;
  perform set_config('request.jwt.claims', '', true);
  ok := false; begin perform pg_buy('tt_owl'); exception when others then ok := true; end;
  rep := rep || case when ok then ' ✓沒登入不能買' else ' ❌沒登入不能買' end;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated', 'is_anonymous', false)::text, true);

  -- 8b. 用真的 authenticated 角色（和前端帶 JWT 一樣的權限）上傳足球生涯、追思、送分
  execute 'set local role authenticated';
  insert into fb_careers(device, name, country, pos, peak, apps, goals, trophies, awards, score, born, died)
    values (d1, '測試球員', '台灣', 'FW', 80, 100, 50, 3, 1, 900, 2000, 2060);
  insert into lives(name, country, age, born, words, data) values ('測試人生', '台灣', 80, 1950, null, '{"title":"t","story":"s","sex":"男"}');
  s := bento_submit('zzpgtestdev0009', '小明', 2600, 40, 0);
  execute 'reset role';
  rep := rep || case when exists (select 1 from fb_careers where uid = ub) and exists (select 1 from lives where uid = ub) then ' ✓登入上傳記帳號' else ' ❌登入上傳記帳號' end;
  rep := rep || case when exists (select 1 from bento_daily where device = ub::text and score = 2600) then ' ✓authenticated送分' else ' ❌authenticated送分' end;

  insert into pg_scores(game, day, device, name, score) values ('metro', td - 3, d1, '舊名', 100);   -- 之後才搬進來的舊裝置列
    -- 9. 刪帳號：B 的紀錄、角色全刪；一人鎮整個刪；兩人鎮鎮長交給丙
  j := pg_delete_account();
  rep := rep || ' delete=' || j::text;
  rep := rep || case when not exists (select 1 from gf_daily where device = ub::text) and not exists (select 1 from zb_endless where device = ub::text)
    and not exists (select 1 from golf_daily where device = ub::text) then ' ✓排行榜清掉' else ' ❌排行榜清掉' end;
  rep := rep || case when not exists (select 1 from pg_scores where device in (ub::text, d1, d2)) then ' ✓共用榜（含舊裝置列）清掉' else ' ❌共用榜（含舊裝置列）清掉' end;
  rep := rep || case when not exists (select 1 from fb_careers where uid = ub) and not exists (select 1 from lives where uid = ub) then ' ✓生涯追思清掉' else ' ❌生涯追思清掉' end;
  rep := rep || case when not exists (select 1 from auth.users where id = ub) and not exists (select 1 from pg_devices where user_id = ub)
    and not exists (select 1 from pg_profiles where user_id = ub) then ' ✓帳號資料清掉' else ' ❌帳號資料清掉' end;
  rep := rep || case when not exists (select 1 from town_towns where id = 'ZZPG1') then ' ✓一人鎮刪除' else ' ❌一人鎮刪除' end;
  rep := rep || case when not exists (select 1 from town_residents where id = r2) and (select mayor from town_residents where id = r3) then ' ✓鎮長交接' else ' ❌鎮長交接' end;
  perform set_config('request.jwt.claims', '', true);
  rep := rep || case when pg_me(d1) = d1 then ' ✓刪後裝置釋出' else ' ❌刪後裝置釋出' end;
  raise exception 'REPORT %', rep;
end $$;
