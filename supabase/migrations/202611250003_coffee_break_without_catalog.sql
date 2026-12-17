-- Coffee Break aún no tiene catálogo; guarda los productos en texto libre
-- dentro de datos_extra.productos_solicitados y deja materiales vacío.
begin;

drop policy if exists solicitudes_guest_create on public.solicitudes;
create policy solicitudes_guest_create on public.solicitudes for insert to anon
  with check (
    solicitante_id is null
    and estado = 'Pendiente'
    and length(trim(solicitante_nombre)) between 2 and 160
    and length(trim(folio)) between 4 and 40
    and length(trim(solicitante_correo)) between 6 and 254
    and trim(solicitante_correo) ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    and seccion in ('Kínder', 'Primaria', 'Secundaria', 'Preparatoria', 'Administrativo')
    and tipo in ('papeleria', 'coffee_break', 'mantenimiento')
    and jsonb_typeof(datos_extra) = 'object'
    and pg_column_size(materiales) <= 32768
    and pg_column_size(datos_extra) <= 32768
    and case
      when jsonb_typeof(materiales) <> 'array' then false
      when tipo = 'mantenimiento' then materiales = '[]'::jsonb
      when tipo = 'papeleria' then jsonb_array_length(materiales) > 0
        and not exists (
          select 1 from jsonb_array_elements(materiales) as material(value)
          where jsonb_typeof(material.value) <> 'object'
            or nullif(trim(material.value ->> 'producto'), '') is null
            or coalesce(material.value ->> 'cantidad', '') !~ '^[1-9][0-9]*$'
        )
      when tipo = 'coffee_break' then
        (
          (jsonb_array_length(materiales) = 0
            and length(trim(coalesce(datos_extra ->> 'productos_solicitados', ''))) between 3 and 2000)
          or
          (jsonb_array_length(materiales) > 0 and not exists (
            select 1 from jsonb_array_elements(materiales) as material(value)
            where jsonb_typeof(material.value) <> 'object'
              or nullif(trim(material.value ->> 'producto'), '') is null
              or coalesce(material.value ->> 'cantidad', '') !~ '^[1-9][0-9]*$'
          ))
        )
      else false
    end
  );

commit;
