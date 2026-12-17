-- Coffee Break y Mantenimiento son existencias de uso interno, no artículos de venta.
begin;

update public.productos
set activo = false,
    visible_solicitudes = false,
    actualizado_en = now()
where categoria in ('Coffee break', 'Mantenimiento / plomería')
  and (activo or visible_solicitudes);

do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'productos_internos_no_se_venden'
      and conrelid = 'public.productos'::regclass
  ) then
    alter table public.productos
      add constraint productos_internos_no_se_venden
      check (
        categoria not in ('Coffee break', 'Mantenimiento / plomería')
        or (not activo and not visible_solicitudes)
      );
  end if;
end $$;

commit;
