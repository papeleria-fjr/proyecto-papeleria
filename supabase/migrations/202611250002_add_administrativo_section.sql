-- Permite que las solicitudes públicas de Coffee Break y Mantenimiento
-- se registren también para el área Administrativa.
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
      when tipo in ('papeleria', 'coffee_break') then jsonb_array_length(materiales) > 0
        and not exists (
          select 1 from jsonb_array_elements(materiales) as material(value)
          where jsonb_typeof(material.value) <> 'object'
            or nullif(trim(material.value ->> 'producto'), '') is null
            or coalesce(material.value ->> 'cantidad', '') !~ '^[1-9][0-9]*$'
        )
      else false
    end
  );

commit;
