# Revisión del inventario recibido

Archivo de origen: `INVENTARIO PAPELERIA FJR 2026 (1).xlsx`. El original no se modificó.

## Hoja principal: INVENTARIO YUYI

- 1008 renglones con descripción; 997 nombres únicos al normalizar mayúsculas, acentos y espacios.
- 1,002 renglones tienen existencia capturada; 15 registran cero; 6 están vacíos.
- Dos existencias requieren revisión: una está escrita como `1mto.70 cm.` y otra como `2.5`.
- Hay 11 renglones adicionales con nombres repetidos; algunos muestran cantidades o unidades distintas. No deben sumarse automáticamente.
- Hay una unidad vacía y dos unidades con valor numérico (`6` y `1`).
- El archivo no contiene columnas de precio de compra ni de venta.

## Otras hojas

- `LLENADO DE INV. VS COMPRAS`: 644 artículos; 84 nombres no aparecen en la hoja principal y 9 existencias difieren entre nombres coincidentes.
- `MERCERIA`: 233 artículos; 80 nombres no aparecen en la hoja principal. Los nombres coincidentes tienen la misma existencia en la comparación.
- `FARMACIA`: 11 artículos; 2 no aparecen en la hoja principal.
- `FERRETERIA` y `RELIGIOSO`: los artículos de esas hojas coinciden con nombres de la principal.
- `SUPER`: 266 renglones, 157 sin existencia y 106 nombres repetidos dentro de esa hoja.
- Las hojas `compras 2026-2027`, `compras super 26-27` y `dipromex` contienen cantidades para comprar y no son una fuente confiable de existencia actual.

## Archivo para revisar

`inventario_yuyi_revision.csv` contiene la hoja principal sin alterar sus cantidades y marca los renglones que necesitan atención. La columna `existencia_original` se conserva como texto para no convertir datos ambiguos automáticamente.

## Carga preparada

Se eligió cargar solo `INVENTARIO YUYI`. El archivo [cargar_inventario_yuyi.sql](cargar_inventario_yuyi.sql) importa al catálogo los 976 renglones sin observaciones y conserva los 32 restantes en la tabla privada de revisión. No suma duplicados, no inventa precios y no activa artículos nuevos.

Para ejecutarlo: primero aplica la migración inicial y después `supabase/migrations/202611100001_catalogo_solicitudes.sql` en **Supabase → SQL Editor → New query**. Luego abre este archivo SQL en VS Code, copia todo, pégalo en el SQL Editor y presiona **Run** una sola vez. El resultado final debe mostrar `1008` filas de origen, `976` listas y `32` para revisar. El SQL protege contra una segunda ejecución accidental.

Los productos importados quedan visibles en **Solicitud de papelería** y en el catálogo de caja. En caja, los que no tienen precio siguen bloqueados para cobrar. Después, en el portal administrador → **Productos**, completa los precios de venta y compra, la unidad o proveedor que haga falta y activa cada producto solo cuando esté listo para venderse. La opción **Mostrar en solicitudes de papelería** controla por separado si aparece en la solicitud.

Si ya ejecutaste la importación antes de instalar esta migración, no vuelvas a ejecutar el importador. La migración agrega `visible_solicitudes` con valor predeterminado `true`, por lo que los productos existentes se harán visibles automáticamente.

Para consultar las filas que requieren atención, ejecuta en SQL Editor:

```sql
select fila_excel, descripcion, unidad_original, existencia_original, observacion
from private.inventario_yuyi_revision
where observacion <> ''
order by fila_excel;
```

El archivo original de Excel no se modificó. La carga todavía requiere que ejecutes el SQL en tu proyecto Supabase.
