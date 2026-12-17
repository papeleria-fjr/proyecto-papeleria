-- Cada cuenta de Dirección queda asociada a una sección académica.
-- La asignación se hace desde los paneles de administración de usuarios.
begin;

alter table public.profiles
  add column if not exists seccion_director text;

alter table public.profiles
  drop constraint if exists profiles_seccion_director_check;
alter table public.profiles
  add constraint profiles_seccion_director_check
  check (seccion_director is null or seccion_director in ('Kínder', 'Primaria', 'Secundaria', 'Preparatoria'));

create or replace function private.director_puede_atender_seccion(p_seccion text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.user_id = (select auth.uid())
      and p.role = 'director'::public.app_role
      and p.activo
      and p.seccion_director = p_seccion
  );
$$;

revoke all on function private.director_puede_atender_seccion(text) from public, anon;
grant execute on function private.director_puede_atender_seccion(text) to authenticated;

drop policy if exists solicitudes_read_owner_or_staff on public.solicitudes;
create policy solicitudes_read_owner_or_staff on public.solicitudes for select to authenticated
  using (
    solicitante_id = (select auth.uid())
    or (select private.has_role(array['admin']::public.app_role[]))
    or (select private.director_puede_atender_seccion(seccion))
    or (
      (select private.has_role(array['cashier']::public.app_role[]))
      and estado in ('Aprobado', 'Preparando', 'Listo', 'Entregado')
    )
  );

drop policy if exists solicitud_events_read_staff on public.solicitud_eventos;
create policy solicitud_events_read_staff on public.solicitud_eventos for select to authenticated
  using (
    (select private.has_role(array['admin', 'cashier']::public.app_role[]))
    or exists (
      select 1 from public.solicitudes s
      where s.id = solicitud_id
        and (select private.director_puede_atender_seccion(s.seccion))
    )
  );

create or replace function public.cambiar_estado_solicitud(
  p_solicitud_id uuid,
  p_estado_nuevo text,
  p_nota text default null
)
returns public.solicitudes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_solicitud public.solicitudes;
  v_estado_anterior text;
  v_permitido boolean := false;
begin
  if not private.has_role(array['admin', 'director', 'cashier']::public.app_role[]) then
    raise exception 'No tienes permiso para cambiar solicitudes.' using errcode = '42501';
  end if;

  select * into v_solicitud
  from public.solicitudes
  where id = p_solicitud_id
  for update;
  if not found then raise exception 'Solicitud no encontrada.' using errcode = 'P0002'; end if;
  v_estado_anterior := v_solicitud.estado;

  if private.has_role(array['admin']::public.app_role[]) then
    v_permitido := (v_solicitud.estado, p_estado_nuevo) in (
      ('Pendiente', 'Aprobado'), ('Pendiente', 'Rechazado'),
      ('Aprobado', 'Preparando'), ('Preparando', 'Listo'), ('Listo', 'Entregado')
    );
  elsif private.has_role(array['director']::public.app_role[]) then
    v_permitido := private.director_puede_atender_seccion(v_solicitud.seccion)
      and v_solicitud.estado = 'Pendiente'
      and p_estado_nuevo in ('Aprobado', 'Rechazado');
  elsif private.has_role(array['cashier']::public.app_role[]) then
    v_permitido := (v_solicitud.estado, p_estado_nuevo) in (
      ('Aprobado', 'Preparando'), ('Preparando', 'Listo'), ('Listo', 'Entregado')
    );
  end if;
  if not v_permitido then raise exception 'Transición de estado no permitida para tu sección.' using errcode = '42501'; end if;

  update public.solicitudes
  set estado = p_estado_nuevo,
      autorizado_por = case when p_estado_nuevo = 'Aprobado' then auth.uid() else autorizado_por end,
      motivo_rechazo = case when p_estado_nuevo = 'Rechazado' then nullif(trim(p_nota), '') else motivo_rechazo end,
      actualizado_en = now()
  where id = p_solicitud_id
  returning * into v_solicitud;

  insert into public.solicitud_eventos (solicitud_id, actor_id, estado_anterior, estado_nuevo, nota)
  values (p_solicitud_id, auth.uid(), v_estado_anterior, p_estado_nuevo, nullif(trim(p_nota), ''));
  return v_solicitud;
end;
$$;

revoke all on function public.cambiar_estado_solicitud(uuid, text, text) from public, anon;
grant execute on function public.cambiar_estado_solicitud(uuid, text, text) to authenticated;

commit;
