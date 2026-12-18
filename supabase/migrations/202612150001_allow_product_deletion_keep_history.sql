-- Permite eliminar productos conservando los datos históricos de ventas e inventario.
-- venta_items ya usa ON DELETE SET NULL y conserva nombre/precio como snapshot.

begin;

alter table public.inventario_movimientosGIT_TERMINAL_PROMPT=1 GIT_ASKPASS= git -c credential.helper= push -u origin main
  add column if not exists producto_nombre text not null default '';

update public.inventario_movimientos as movimiento
set producto_nombre = producto.nombre
from public.productos as producto
where movimiento.producto_id = producto.id
  and movimiento.producto_nombre = '';

alter table public.inventario_movimientos
  alter column producto_id drop not null;

alter table public.inventario_movimientos
  drop constraint if exists inventario_movimientos_producto_id_fkey;

alter table public.inventario_movimientos
  add constraint inventario_movimientos_producto_id_fkey
  foreign key (producto_id)
  references public.productos(id)
  on delete set null;

create or replace function public.registrar_nombre_producto_movimiento()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.producto_id is not null and new.producto_nombre = '' then
    select producto.nombre
      into new.producto_nombre
    from public.productos as producto
    where producto.id = new.producto_id;
  end if;
  return new;
end;
$$;

drop trigger if exists inventario_movimientos_nombre_producto on public.inventario_movimientos;
create trigger inventario_movimientos_nombre_producto
before insert on public.inventario_movimientos
for each row execute function public.registrar_nombre_producto_movimiento();

commit;
