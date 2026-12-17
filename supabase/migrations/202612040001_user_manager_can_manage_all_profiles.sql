-- Permite que Administración de usuarios vea la misma lista de cuentas
-- que el panel de Administración. Los cambios siguen pasando por la Edge
-- Function gestion-usuarios, que valida el rol y protege la sesión actual.
drop policy if exists profiles_read_self_or_admin on public.profiles;
create policy profiles_read_self_or_admin on public.profiles for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_role(array['admin']::public.app_role[]))
    or (
      (select private.has_role(array['user_manager']::public.app_role[]))
      and role in ('requester', 'director', 'cashier', 'user_manager', 'admin')
    )
  );
