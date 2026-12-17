-- 01 - Personal, roles y estado de acceso.
select nombre, correo, role, activo, creado_en
from public.profiles
order by role, nombre;

-- 02 - Proveedores activos.
select nombre, contacto, correo, telefono
from public.proveedores
where activo = true
order by nombre;
