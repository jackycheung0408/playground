-- 春聯小舖：解鎖碼改成「一組 3 副」（NT$60）。接在 cl_unlock.sql 之後套用；套用要先問使用者。
alter table public.cl_codes add column if not exists used text[] not null default '{}';  -- 已解鎖的作品代號

-- 回傳剩幾副（>=0）；-1 碼不對或裝置超過 3 台；-2 次數用完。同一副重複呼叫不扣次數。
create or replace function public.cl_use(p_code text, p_device text, p_work text)
returns int language plpgsql security definer set search_path = '' as $$
declare c text := upper(regexp_replace(coalesce(p_code,''), '[^A-Za-z0-9]', '', 'g'));
  r public.cl_codes;
begin
  if length(coalesce(p_device,'')) not between 8 and 64 or length(coalesce(p_work,'')) not between 3 and 80 then return -1; end if;
  select * into r from public.cl_codes where code = c for update;
  if not found or not (p_device = any(r.devices) or cardinality(r.devices) < 3) then return -1; end if;
  if not (p_work = any(r.used)) then
    if cardinality(r.used) >= 3 then return -2; end if;
    r.used := r.used || p_work;
  end if;
  update public.cl_codes set used = r.used,
    devices = case when p_device = any(devices) then devices else devices || p_device end,
    used_at = coalesce(used_at, now()) where code = c;
  return 3 - cardinality(r.used);
end $$;
revoke all on function public.cl_use(text,text,text) from public;
grant execute on function public.cl_use(text,text,text) to anon, authenticated;
drop function if exists public.cl_unlock(text,text);  -- 舊的永久解鎖，沒上線過
