-- Conserva el historial de inventario cuando un artículo ya no se utiliza.
begin;

alter table public.productos
  add column if not exists archivado boolean not null default false;

grant update (archivado) on public.productos to authenticated;

commit;
