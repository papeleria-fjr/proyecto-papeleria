# Guía rápida de la base de datos

La base está agrupada por función. Las tablas permanecen en el esquema `public` porque las aplicaciones React ya consultan esos nombres y usan las políticas RLS definidas en la migración. No muevas ni renombres tablas desde Table Editor sin actualizar también la aplicación y sus permisos.

## Dónde está cada dato

| Área | Tablas | Qué guardan |
|---|---|---|
| Personal y acceso | `profiles` y Authentication → Users | Nombre, correo, rol y acceso. `profiles.user_id` apunta al usuario de Supabase Auth. |
| Catálogo | `productos`; vista `catalogo_publico` | Productos, precios y existencias. La vista solo muestra los datos públicos del catálogo. |
| Solicitudes | `solicitudes`; `solicitud_eventos` | Datos de cada solicitud y el historial de cambios de estado. La columna `tipo` separa Papelería, Coffee Break y Mantenimiento. |
| Proveedores | `proveedores` | Contactos de proveedores. |
| Ventas | `ventas`; `venta_items` | Encabezado de la venta y sus productos. `venta_items.venta_id` apunta a `ventas.id`. |
| Historial de inventario | `inventario_movimientos` | Entradas, ajustes y salidas por venta o entrega de solicitudes. |

Las funciones SQL realizan acciones controladas: `cambiar_estado_solicitud`, `registrar_venta`, `ajustar_existencia` y `consultar_estado_solicitud`. No edites las tablas de ventas ni ajustes existencias manualmente; usa el sistema para conservar el historial y las validaciones.

## Encontrar la información en Supabase

1. **Table Editor** muestra los registros. Selecciona el esquema `public` y abre la tabla correspondiente usando la tabla de arriba.
2. **SQL Editor** sirve para buscar, filtrar y resumir varios datos relacionados. Abre los archivos de `supabase/consultas/`, copia una consulta y pégala en una pestaña nueva.
3. Guarda cada consulta con un nombre que empiece por su número, por ejemplo `01 - Solicitudes pendientes`. Así quedan juntas y en orden en la lista de consultas.
4. Las consultas de esa carpeta son de lectura. Puedes ejecutarlas para consultar; no cambian los registros.

## Consultas incluidas

- `01_solicitudes.sql`: solicitudes recientes, pendientes y filtros por tipo/estado.
- `02_inventario.sql`: catálogo, existencias bajas y movimientos.
- `03_ventas.sql`: ventas recientes, resumen diario y detalle de un folio.
- `04_personal_proveedores.sql`: roles del personal y directorio de proveedores.

Las solicitudes públicas no requieren cuenta, pero solo pueden crear registros pendientes. La información interna requiere inicio de sesión y permisos. Mantén habilitadas las políticas RLS de la migración.

## Importar el inventario recibido

Revisa el [informe y pasos de carga](importacion/REVISION_INVENTARIO.md), el [CSV de revisión](importacion/inventario_yuyi_revision.csv) y el [SQL preparado](importacion/cargar_inventario_yuyi.sql). La carga deja inactivos los productos nuevos hasta que agregues sus precios.
