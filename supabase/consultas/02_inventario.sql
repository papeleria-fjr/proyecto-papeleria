-- 01 - Productos activos y sus existencias.
select id, sku, nombre, categoria, unidad, precio_venta,
       existencia, existencia_minima, proveedor
from public.productos
where activo = true
order by categoria, nombre;

-- 02 - Productos que necesitan reabastecimiento.
select id, sku, nombre, existencia, existencia_minima, proveedor
from public.productos
where activo = true and existencia <= existencia_minima
order by existencia asc, nombre;

-- 03 - Historial reciente de entradas, ajustes, ventas y entregas de solicitudes.
select m.creado_en, p.nombre as producto, m.tipo, m.cantidad,
       m.motivo, pr.nombre as responsable, m.venta_id
from public.inventario_movimientos m
join public.productos p on p.id = m.producto_id
left join public.profiles pr on pr.user_id = m.actor_id
order by m.creado_en desc
limit 100;
