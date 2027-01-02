-- 春聯小舖：NT$29 解鎖碼（去浮水印）。套用要先問使用者。
-- 前端只能呼叫 cl_unlock；資料表開 RLS 且不給任何 policy，讀不到碼。
create table if not exists public.cl_codes (
  code text primary key,
  devices text[] not null default '{}',   -- 用過的裝置，最多 3 台（換手機、清資料）
  created_at timestamptz not null default now(),
  used_at timestamptz
);
alter table public.cl_codes enable row level security;
revoke all on public.cl_codes from anon, authenticated;

create or replace function public.cl_unlock(p_code text, p_device text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare c text := upper(regexp_replace(coalesce(p_code,''), '[^A-Za-z0-9]', '', 'g'));
begin
  if length(coalesce(p_device,'')) not between 8 and 64 then return false; end if;
  update public.cl_codes
     set devices = case when p_device = any(devices) then devices else devices || p_device end,
         used_at = coalesce(used_at, now())
   where code = c and (p_device = any(devices) or cardinality(devices) < 3);
  return found;
end $$;
revoke all on function public.cl_unlock(text,text) from public;
grant execute on function public.cl_unlock(text,text) to anon, authenticated;

-- 產生 20 組碼（在 SQL 編輯器手動跑，結果抄下來，付款後一人給一組）：
-- insert into public.cl_codes(code)
--   select upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)) from generate_series(1,20)
--   returning code;
