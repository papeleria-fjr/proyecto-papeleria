-- Las solicitudes de papelería consumen inventario cuando Caja registra la entrega.
-- La operación y su movimiento de historial ocurren en la misma transacción.
begin;

alter table public.inventario_movimientos
  drop constraint if exists inventario_movimientos_tipo_check;

alter table public.inventario_movimientos
  add constraint inventario_movimientos_tipo_check
  check (tipo in ('entrada', 'ajuste', 'venta', 'solicitud'));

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
  v_item record;
  v_producto public.productos;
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

  -- Solo se descuenta al entregar material de papelería, no al aprobarlo ni prepararlo.
  if p_estado_nuevo = 'Entregado'
     and v_estado_anterior = 'Listo'
     and v_solicitud.tipo = 'papeleria' then
    if jsonb_typeof(v_solicitud.materiales) is distinct from 'array' then
      raise exception 'La solicitud no contiene materiales para descontar.' using errcode = '22023';
    end if;
    if jsonb_array_length(v_solicitud.materiales) = 0 then
      raise exception 'La solicitud no contiene materiales para descontar.' using errcode = '22023';
    end if;

    if exists (
      select 1
      from jsonb_array_elements(v_solicitud.materiales) as item(value)
      where coalesce((item.value ->> 'producto_id')::bigint, 0) <= 0
         or coalesce((item.value ->> 'cantidad')::integer, 0) <= 0
    ) then
      raise exception 'La solicitud contiene productos o cantidades inválidas.' using errcode = '22023';
    end if;

    -- Agrupa productos repetidos y bloquea en orden estable, igual que registrar_venta.
    for v_item in
      select (item.value ->> 'producto_id')::bigint as producto_id,
             sum((item.value ->> 'cantidad')::integer)::integer as cantidad
      from jsonb_array_elements(v_solicitud.materiales) as item(value)
      group by (item.value ->> 'producto_id')::bigint
      order by (item.value ->> 'producto_id')::bigint
    loop
      select * into v_producto
      from public.productos
      where id = v_item.producto_id
      for update;

      if not found then
        raise exception 'No se encontró el producto % de la solicitud.', v_item.producto_id using errcode = '22023';
      end if;
      if v_producto.existencia < v_item.cantidad then
        raise exception 'Existencia insuficiente para entregar %. Disponible: %, solicitado: %.',
          v_producto.nombre, v_producto.existencia, v_item.cantidad using errcode = '22023';
      end if;

      update public.productos
      set existencia = existencia - v_item.cantidad,
          actualizado_en = now()
      where id = v_producto.id;

      insert into public.inventario_movimientos (producto_id, actor_id, tipo, cantidad, motivo)
      values (
        v_producto.id,
        auth.uid(),
        'solicitud',
        -v_item.cantidad,
        'Entrega de solicitud ' || v_solicitud.folio
      );
    end loop;
  end if;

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
