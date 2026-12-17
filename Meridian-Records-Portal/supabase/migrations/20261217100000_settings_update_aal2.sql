-- While manager MFA is enforced, changing app_settings also needs aal2.
-- Without this, a manager signed in with only a password (aal1) could switch
-- require_manager_mfa off and so bypass the MFA policies on audit_log and
-- notifications (SPEC 7.4). Restrictive, so it is AND-ed with the existing
-- permissive "manager updates settings" policy.
--
-- The subquery reads the row as it is before the update, so both checks use
-- the current setting: when MFA is on, an aal1 session cannot change anything.

create policy "settings update needs aal2 when enforced" on public.app_settings
  as restrictive for update to authenticated
  using (
    not (select s.require_manager_mfa from public.app_settings s where s.id = 1)
    or (select auth.jwt() ->> 'aal') = 'aal2'
  )
  with check (
    not (select s.require_manager_mfa from public.app_settings s where s.id = 1)
    or (select auth.jwt() ->> 'aal') = 'aal2'
  );
