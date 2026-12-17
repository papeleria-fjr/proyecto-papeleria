-- El administrador de usuarios solo puede consultar perfiles operativos.
-- La edición directa de perfiles continúa reservada al rol admin.
drop policy if exists profiles_read_self_or_admin on public.profiles;
create policy profiles_read_self_or_admin on public.profiles for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_role(array['admin']::public.app_role[]))
    or (
      (select private.has_role(array['user_manager']::public.app_role[]))
      and role in ('requester', 'director', 'cashier')
    )
  );
