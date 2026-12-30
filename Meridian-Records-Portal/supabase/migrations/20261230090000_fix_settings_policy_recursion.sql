-- Fix for 20261217100000_settings_update_aal2.sql.
--
-- That policy read public.app_settings inside a policy ON public.app_settings.
-- PostgreSQL refuses any policy that queries its own table ("infinite
-- recursion detected in policy for relation app_settings"), so EVERY update
-- of app_settings failed, also for a manager while MFA is off (test-rls case 20).
--
-- The current setting is now read through a SECURITY DEFINER helper, which
-- runs as the table owner and so does not re-enter the policy. It still sees
-- the row as it was before the update, so an aal1 manager cannot switch
-- require_manager_mfa off while it is on.

create or replace function private.manager_mfa_required()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.require_manager_mfa from public.app_settings s where s.id = 1), false);
$$;

revoke execute on function private.manager_mfa_required() from public, anon;
grant execute on function private.manager_mfa_required() to authenticated, service_role;

drop policy if exists "settings update needs aal2 when enforced" on public.app_settings;

create policy "settings update needs aal2 when enforced" on public.app_settings
  as restrictive for update to authenticated
  using (
    not (select private.manager_mfa_required())
    or (select auth.jwt() ->> 'aal') = 'aal2'
  )
  with check (
    not (select private.manager_mfa_required())
    or (select auth.jwt() ->> 'aal') = 'aal2'
  );
