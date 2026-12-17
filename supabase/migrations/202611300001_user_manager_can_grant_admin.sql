-- Permite que user_manager consulte las cuentas admin y asigne ese rol al crear
-- o promover una cuenta operativa. Las ediciones, bajas y eliminaciones pasan
-- por la Edge Function gestion-usuarios, que valida permisos y protege el
-- último administrador activo y la cuenta de quien inició sesión.
drop policy if exists profiles_read_self_or_admin on public.profiles;
create policy profiles_read_self_or_admin on public.profiles for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_role(array['admin']::public.app_role[]))
    or (
      (select private.has_role(array['user_manager']::public.app_role[]))
      and role in ('requester', 'director', 'cashier', 'admin')
    )
  );
