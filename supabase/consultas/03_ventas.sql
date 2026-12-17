-- 01 - Ventas recientes.
select v.folio, v.creado_en, v.persona, p.nombre as cajero,
       v.subtotal, v.total, v.recibido, v.cambio
from public.ventas v
left join public.profiles p on p.user_id = v.cajero_id
order by v.creado_en desc
limit 100;

-- 02 - Resumen de ventas del día en horario de Monterrey.
select (creado_en at time zone 'America/Monterrey')::date as fecha_local,
       count(*) as numero_ventas, sum(total) as total_vendido
from public.ventas
where (creado_en at time zone 'America/Monterrey')::date =
      (now() at time zone 'America/Monterrey')::date
group by fecha_local;

-- 03 - Detalle de una venta (reemplaza el folio).
select v.folio, v.creado_en, i.nombre_producto, i.cantidad,
       i.precio_unitario, i.subtotal
from public.ventas v
join public.venta_items i on i.venta_id = v.id
where v.folio = 'V-PEGA-AQUI-EL-FOLIO'
order by i.nombre_producto;
