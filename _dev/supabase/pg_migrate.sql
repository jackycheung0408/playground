-- 把各遊戲舊排行榜搬進 pg_scores（先跑 pg_scores.sql）。可重複執行：已有的 (game, day, device) 不覆蓋。
-- 舊表與舊 RPC 保留不刪。附加欄位存進 extra（去掉 id／device／name／day／reports／hidden／時間戳），榜上原樣回傳。
-- 同一 (game, day, device) 有多列時，先插入的（排序最好的）留下。
create or replace function pg_tmp_extra(j jsonb) returns jsonb language sql immutable as $$
  select j - 'id' - 'device' - 'name' - 'reports' - 'hidden' - 'updated_at' - 'created_at' - 'week'
$$;

insert into pg_scores(game, day, device, name, score, extra, hidden, reports, updated_at)
select 'pore', day, device, name, score, pg_tmp_extra(to_jsonb(t)) - 'day', hidden, reports, updated_at from pore_daily t order by score desc
on conflict do nothing;
insert into pg_scores(game, day, device, name, score, extra, hidden, reports, updated_at)
select 'bento', day, device, name, score, pg_tmp_extra(to_jsonb(t)) - 'day', hidden, reports, created_at from bento_daily t order by score desc
on conflict do nothing;
insert into pg_scores(game, day, device, name, score, extra, hidden, reports, updated_at)
select 'goldfish', day, device, name, score, pg_tmp_extra(to_jsonb(t)) - 'day', hidden, reports, updated_at from gf_daily t order by score desc
on conflict do nothing;
insert into pg_scores(game, day, device, name, score, extra, hidden, reports, updated_at)
select 'chunlian', day, device, name, score, pg_tmp_extra(to_jsonb(t)) - 'day', hidden, reports, updated_at from cl_daily t order by score desc
on conflict do nothing;
insert into pg_scores(game, day, device, name, score, extra, hidden, reports, updated_at)
select 'dishes', day, device, name, score, pg_tmp_extra(to_jsonb(t)) - 'day', hidden, reports, updated_at from dish_daily t order by score desc
on conflict do nothing;
insert into pg_scores(game, day, device, name, score, extra, hidden, reports, updated_at)
select 'scratch', day, device, name, score, pg_tmp_extra(to_jsonb(t)) - 'day', hidden, reports, updated_at from sc_daily t order by score desc
on conflict do nothing;
insert into pg_scores(game, day, device, name, score, extra, hidden, reports, updated_at)
select 'eggcake', day, device, name, score, pg_tmp_extra(to_jsonb(t)) - 'day', hidden, reports, updated_at from egg_daily t order by score desc
on conflict do nothing;
insert into pg_scores(game, day, device, name, score, extra, hidden, reports, updated_at)
select 'golf', day, device, name, strokes::bigint*10000 + least(sec, 9999), pg_tmp_extra(to_jsonb(t)) - 'day', hidden, reports, updated_at from golf_daily t order by strokes, sec
on conflict do nothing;
insert into pg_scores(game, day, device, name, score, extra, hidden, reports, updated_at)
select 'onestroke', day, device, name, ms, pg_tmp_extra(to_jsonb(t)) - 'day', hidden, reports, updated_at from stroke_daily t order by ms
on conflict do nothing;
-- boba：每週表 → 用該週週一當 day
insert into pg_scores(game, day, device, name, score, extra, hidden, reports, updated_at)
select 'boba', week, device, name, asset, pg_tmp_extra(to_jsonb(t)), hidden, reports, coalesce((to_jsonb(t)->>'updated_at')::timestamptz, (to_jsonb(t)->>'created_at')::timestamptz, now()) from boba_runs t order by asset desc
on conflict do nothing;
-- zombie／claw：每裝置一列的歷史榜 → 用最後更新那天當 day（claw 的 day 是遊戲內天數，留在 extra）
insert into pg_scores(game, day, device, name, score, extra, hidden, reports, updated_at)
select 'zombie', (updated_at at time zone 'Asia/Taipei')::date, device, name, score, pg_tmp_extra(to_jsonb(t)) - 'day', hidden, reports, updated_at from zb_endless t
on conflict do nothing;
insert into pg_scores(game, day, device, name, score, extra, hidden, reports, updated_at)
select 'claw', (updated_at at time zone 'Asia/Taipei')::date, device, name, assets, pg_tmp_extra(to_jsonb(t)), hidden, reports, updated_at from cw_board t
on conflict do nothing;

drop function pg_tmp_extra(jsonb);
-- 檢查：select game, count(*), count(*) filter (where hidden) from pg_scores group by game order by game;
