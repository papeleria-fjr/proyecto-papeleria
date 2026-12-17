# Sistema de Papelería Integrado

Portal administrativo y de caja conectado a la instancia Supabase configurada en el `.env.local` de la carpeta principal.

Desde la carpeta principal, instala las dependencias de este portal y ejecútalo:

```bash
cd sistema-papeleria-integrado
npm install
npm run dev
```

Vite usa el puerto 5173. Las cuentas de administración y caja se validan con Supabase Auth y el rol activo de `public.profiles`. Los solicitantes de formularios pueden enviar sin cuenta; solo pueden crear solicitudes pendientes. El personal necesita iniciar sesión.

Antes de usar el portal, aplica la migración `supabase/migrations/202611090001_initial_schema.sql` en el SQL Editor de Supabase y configura las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` en `.env.local` en la carpeta principal. Nunca pongas una clave `service_role` en el cliente.
