-- Permite al personal autenticado actualizar la marca de archivo.
-- La política productos_admin_manage limita esta operación a rol admin.
grant update (archivado) on public.productos to authenticated;
