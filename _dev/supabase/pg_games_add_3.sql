-- 2026-12-13 新增 3 款到全站排行榜設定表（pg_scores.sql 已含同樣內容；單獨套這段即可）
insert into public.pg_games(game, min_score, max_score, low_better, min_gap_sec) values
  ('breakfast', 0, 12000, false, 10),
  ('zongzi',    0,  1000, false, 10),
  ('crossing',  0, 100000, false, 10)
on conflict (game) do update set min_score = excluded.min_score, max_score = excluded.max_score,
  low_better = excluded.low_better, min_gap_sec = excluded.min_gap_sec;
