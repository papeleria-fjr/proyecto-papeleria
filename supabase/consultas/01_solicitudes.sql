-- 01 - Solicitudes recientes: cambia el ORDER/LIMIT para ajustar la búsqueda.
select folio, tipo, solicitante_nombre, solicitante_correo, seccion,
       estado, materiales, creado_en, actualizado_en
from public.solicitudes
order by creado_en desc
limit 100;

-- 02 - Solicitudes pendientes para revisión.
select folio, tipo, solicitante_nombre, solicitante_correo, seccion,
       materiales, datos_extra, creado_en
from public.solicitudes
where estado = 'Pendiente'
order by creado_en asc;

-- 03 - Buscar una solicitud por folio (reemplaza el valor entre comillas).
select folio, tipo, solicitante_nombre, solicitante_correo, seccion,
       estado, materiales, datos_extra, creado_en, actualizado_en
from public.solicitudes
where folio = 'PAP-PEGA-AQUI-EL-FOLIO';

-- 04 - Conteo por tipo y estado.
select tipo, estado, count(*) as cantidad
from public.solicitudes
group by tipo, estado
order by tipo, estado;
