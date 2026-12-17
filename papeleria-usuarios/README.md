# Gestión de usuarios

Aplicación independiente para que una cuenta con rol activo `user_manager` cree cuentas de solicitante, director, cajero y administrador, y administre el acceso de las cuentas operativas.

## Ejecutar localmente

Desde la carpeta principal del repositorio:

```bash
cd papeleria-usuarios
npm install
npm run dev
```

Abre `http://localhost:5178`. La app lee `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` del `.env.local` que está en la carpeta principal.

## Configuración de Supabase

Antes de iniciar sesión, aplica las migraciones de `supabase/migrations` y despliega la Edge Function `gestion-usuarios`. El administrador principal crea la cuenta autorizada en Supabase Authentication y le asigna el rol `user_manager` desde el portal administrativo.

La app valida el rol en cada inicio de sesión y la Edge Function vuelve a validarlo. La administradora puede crear y administrar cuentas operativas y de Administrador: editar sus datos, dar de baja o reactivar el acceso, y eliminar la cuenta permanentemente. No puede editar ni eliminar su propia cuenta, y debe quedar al menos un Administrador activo. Las cuentas con ventas o movimientos vinculados no se pueden eliminar para conservar el historial. No pongas una clave `service_role` en esta app ni en variables `VITE_`.

## Despliegue independiente

Configura `papeleria-usuarios` como directorio raíz del proyecto en el servicio de hosting, con `npm run build` como comando de compilación y `dist` como directorio de publicación. Define las dos variables públicas de Supabase en el entorno de ese despliegue.
