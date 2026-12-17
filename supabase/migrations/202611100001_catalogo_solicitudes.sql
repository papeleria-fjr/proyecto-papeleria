-- Separa la visibilidad para solicitudes de la disponibilidad para vender.
-- Un producto puede mostrarse al solicitante aunque siga inactivo para caja
-- mientras se capturan sus precios.

begin;

alter table public.productos
  add column if not exists visible_solicitudes boolean not null default true;

create index if not exists productos_visible_solicitudes_nombre_idx
  on public.productos (nombre)
  where visible_solicitudes = true;

grant select (id, sku, nombre, descripcion, categoria, unidad, precio_venta, existencia, visible_solicitudes)
  on public.productos to anon;
grant insert (visible_solicitudes) on public.productos to authenticated;
grant update (visible_solicitudes) on public.productos to authenticated;

drop policy if exists productos_public_catalog on public.productos;
create policy productos_public_catalog on public.productos
  for select to anon
  using (visible_solicitudes = true);

create or replace view public.catalogo_publico
with (security_invoker = true) as
  select id, sku, nombre, descripcion, categoria, unidad, precio_venta, existencia
  from public.productos
  where visible_solicitudes = true;

grant select on public.catalogo_publico to anon, authenticated;

commit;
