-- play_hit 加固回滾實測：結果在 REPORT（最後 raise exception → 全部回滾）。接在 plays_guard.sql 之後貼上。
do $$
declare
  rep text := '';
  b0 bigint; b1 bigint; b2 bigint; b3 bigint; b4 bigint;
  i int;
  dd date := (now() at time zone 'Asia/Taipei')::date;
begin
  select coalesce(sum(n),0) into b0 from public.plays where game = 'life' and kind = 'start' and day = dd;
  -- 來源 A 連打 35 次：只應該多 30
  perform set_config('request.headers', '{"cf-connecting-ip":"1.2.3.4"}', true);
  for i in 1..35 loop perform public.play_hit('life', 'start'); end loop;
  select coalesce(sum(n),0) into b1 from public.plays where game = 'life' and kind = 'start' and day = dd;
  rep := rep || ' 來源A連打35=' || (b1 - b0) || '(應30)';
  -- 來源 B 再打 5 次：應該多 5
  perform set_config('request.headers', '{"x-forwarded-for":"5.6.7.8, 9.9.9.9"}', true);
  for i in 1..5 loop perform public.play_hit('life', 'start'); end loop;
  select coalesce(sum(n),0) into b2 from public.plays where game = 'life' and kind = 'start' and day = dd;
  rep := rep || ' 來源B打5=' || (b2 - b1) || '(應5)';
  -- 同來源 A 的 finish 另算額度：應該多 3
  perform set_config('request.headers', '{"cf-connecting-ip":"1.2.3.4"}', true);
  select coalesce(sum(n),0) into b3 from public.plays where game = 'life' and kind = 'finish' and day = dd;
  for i in 1..3 loop perform public.play_hit('life', 'finish'); end loop;
  select coalesce(sum(n),0) into b4 from public.plays where game = 'life' and kind = 'finish' and day = dd;
  rep := rep || ' A的finish打3=' || (b4 - b3) || '(應3)';
  -- 抓不到 IP：不限制，打 35 次應該多 35
  perform set_config('request.headers', '', true);
  select coalesce(sum(n),0) into b3 from public.plays where game = 'football' and kind = 'start' and day = dd;
  for i in 1..35 loop perform public.play_hit('football', 'start'); end loop;
  select coalesce(sum(n),0) into b4 from public.plays where game = 'football' and kind = 'start' and day = dd;
  rep := rep || ' 無IP打35=' || (b4 - b3) || '(應35)';
  -- 非法參數：不報錯、不記
  perform public.play_hit('hack', 'start');
  perform public.play_hit('life', 'x');
  rep := rep || ' 非法參數=不報錯 plays_src筆數=' || (select count(*) from public.plays_src where game not in ('life','football') or kind not in ('start','finish')) || '(應0)';
  raise exception 'REPORT %', rep;
end $$;
