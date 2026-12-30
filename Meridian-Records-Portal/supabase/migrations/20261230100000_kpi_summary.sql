-- KPI dashboard (SPEC 12). Returns aggregates only: no names, codes or results.
-- One row per branch plus an "ALL" row (branch_id null) for the whole chain.
--
-- SECURITY DEFINER so it can count across tables, so it checks the caller itself:
--   * managers only (42501 otherwise)
--   * aal2 required while app_settings.require_manager_mfa is on (same rule as
--     the restrictive audit_log / notifications policies, SPEC 7.4)
--
-- Definitions (window = orders created in the last p_days days):
--   median_tat_hours     median of released_at - created_at, released orders
--   portal_delivery_pct  % of released orders downloaded within 7 days of release
--   retest_pct           % of orders with retest_count > 0
--   amended_pct          % of released orders whose latest report version > 1
--   registered_today     patients registered today (Asia/Dhaka), by branch

create or replace function public.kpi_summary(p_days integer default 30)
returns table (
  branch_id           uuid,
  branch_code         text,
  branch_name         text,
  orders_total        bigint,
  released_total      bigint,
  median_tat_hours    numeric,
  delivered_7d        bigint,
  portal_delivery_pct numeric,
  retest_orders       bigint,
  retest_pct          numeric,
  amended_orders      bigint,
  amended_pct         numeric,
  registered_today    bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_since timestamptz;
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
begin
  if coalesce(private.staff_role(), '') <> 'manager' then
    raise exception 'managers only' using errcode = '42501';
  end if;

  if coalesce((select s.require_manager_mfa from public.app_settings s where s.id = 1), false)
     and coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    raise exception 'multi-factor authentication required' using errcode = '42501';
  end if;

  if p_days is null or p_days < 1 or p_days > 365 then
    raise exception 'p_days must be between 1 and 365' using errcode = '22023';
  end if;
  v_since := now() - make_interval(days => p_days);

  return query
  with o as (
    select
      ord.branch_id,
      ord.retest_count,
      ord.released_at,
      ord.downloaded_at,
      ord.created_at,
      (ord.released_at is not null) as released,
      exists (
        select 1 from public.reports r
        where r.order_id = ord.id and r.version > 1
      ) as amended
    from public.orders ord
    where ord.created_at >= v_since
  ),
  per_branch as (
    select
      o.branch_id,
      count(*)                                               as orders_total,
      count(*) filter (where o.released)                     as released_total,
      percentile_cont(0.5) within group (
        order by extract(epoch from (o.released_at - o.created_at)) / 3600.0
      ) filter (where o.released)                            as median_tat_hours,
      count(*) filter (
        where o.released and o.downloaded_at is not null
          and o.downloaded_at <= o.released_at + interval '7 days'
      )                                                      as delivered_7d,
      count(*) filter (where o.retest_count > 0)             as retest_orders,
      count(*) filter (where o.released and o.amended)       as amended_orders
    from o
    group by grouping sets ((o.branch_id), ())
  ),
  reg_today as (
    select p.registered_branch_id as branch_id, count(*) as n
    from public.patients p
    where (p.created_at at time zone 'Asia/Dhaka')::date = v_today
    group by grouping sets ((p.registered_branch_id), ())
  ),
  branch_rows as (
    select b.id as branch_id, b.code, b.name from public.branches b
    union all
    select null::uuid, 'ALL', 'All branches'
  )
  select
    br.branch_id,
    br.code,
    br.name,
    coalesce(pb.orders_total, 0),
    coalesce(pb.released_total, 0),
    round(pb.median_tat_hours::numeric, 1),
    coalesce(pb.delivered_7d, 0),
    case when coalesce(pb.released_total, 0) = 0 then null
         else round(100.0 * pb.delivered_7d / pb.released_total, 1) end,
    coalesce(pb.retest_orders, 0),
    case when coalesce(pb.orders_total, 0) = 0 then null
         else round(100.0 * pb.retest_orders / pb.orders_total, 1) end,
    coalesce(pb.amended_orders, 0),
    case when coalesce(pb.released_total, 0) = 0 then null
         else round(100.0 * pb.amended_orders / pb.released_total, 1) end,
    coalesce(t.n, 0)
  from branch_rows br
  left join per_branch pb on pb.branch_id is not distinct from br.branch_id
  left join reg_today t on t.branch_id is not distinct from br.branch_id
  order by br.branch_id is null, br.code;
end;
$$;

revoke execute on function public.kpi_summary(integer) from public, anon;
grant execute on function public.kpi_summary(integer) to authenticated;
