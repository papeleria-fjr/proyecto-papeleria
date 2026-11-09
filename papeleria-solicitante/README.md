# Sistema de Papelería Escolar

Proyecto independiente creado con React, Vite y TypeScript a partir del diseño de Figma.

## Ejecutar en Visual Studio Code

1. Abre esta carpeta en Visual Studio Code.
2. Abre la terminal integrada.
3. Ejecuta `npm install`.
4. Ejecuta `npm run dev`.
5. Abre la dirección local que muestre Vite.

## Plantillas

- `SolicitanteTemplate.tsx`: registro, catálogo y carrito.
- `DirectorTemplate.tsx`: revisión, aprobación o rechazo.
- `CajeroTemplate.tsx`: preparación y finalización del pedido.
- `NotificacionTemplate.tsx`: aviso directo al solicitante.
- `CoffeeBreakTemplate.tsx` y `MantenimientoTemplate.tsx`: formularios que registran solicitudes en `sistema-papeleria-integrado`.

Para que las solicitudes de Coffee Break y Mantenimiento aparezcan en Administración, ejecuta también `sistema-papeleria-integrado` en el puerto 5173. Vite de esta app reenvía `/api` a ese servidor; Mantenimiento se consulta en Administración → Solicitudes → Mantenimiento.

La barra superior permite cambiar entre vistas. El flujo funcional también avanza automáticamente al enviar, aprobar y marcar el pedido como listo.
