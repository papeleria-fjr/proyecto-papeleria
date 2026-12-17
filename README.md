# Sistema de Papelería

El repositorio reúne el portal administrativo, las apps de solicitante, dirección, caja y gestión de usuarios. Caja se ejecuta como una aplicación independiente en `papeleria-caja`; el portal integrado queda para administración y dirección. Todas las apps comparten Supabase.

## Configurar Supabase

1. Copia `.env.example` como `.env.local` en esta carpeta principal. Conserva el archivo local si ya lo configuraste. Completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` desde el panel de Supabase.
2. En Supabase abre **SQL Editor → New query**, pega el contenido de `supabase/migrations/202611090001_initial_schema.sql` y ejecuta la migración.
3. Ejecuta también `supabase/migrations/202611100001_catalogo_solicitudes.sql` en el SQL Editor. Esta migración hace que el inventario pueda mostrarse en solicitudes aunque todavía no tenga precio, y mantiene esos artículos bloqueados para cobrar.
4. Si todavía no están aplicadas, ejecuta en orden `202611240001_add_user_manager_role.sql` y `202611240002_user_manager_profiles_policy.sql`.
5. Ejecuta en orden `202611250001_internal_inventory_categories.sql`, `202611250002_add_administrativo_section.sql` y `202611250003_coffee_break_without_catalog.sql`.
6. Ejecuta `202611300001_user_manager_can_grant_admin.sql` y luego `202612040001_user_manager_can_manage_all_profiles.sql`.
7. Ejecuta `202612040002_director_section_permissions.sql`. Añade la asignación de sección para Dirección y limita en Supabase la lectura y aprobación a las solicitudes de esa sección.
8. En **Authentication → Users**, crea una cuenta para ti y marca el correo como confirmado. La migración inicial crea su perfil con rol `requester`. Asigna el primer rol administrador en SQL Editor, reemplazando el correo:

   ```sql
   update public.profiles
   set role = 'admin', activo = true
   where lower(correo) = lower('tu-correo@colegio.edu.mx');
   ```

9. Despliega la función actualizada de administración de cuentas con `npx supabase functions deploy gestion-usuarios --project-ref osuelflqypebnjvwnuqw` desde esta carpeta.
10. Crea o edita las cuentas de Dirección desde **Administración → Usuarios** o desde Gestión de usuarios. Al asignar el rol `director`, selecciona Kínder, Primaria, Secundaria o Preparatoria. Cada director verá y podrá aprobar solicitudes de esa sección; las solicitudes de sección Administrativo quedan para Administración. Asigna una sección a los directores existentes antes de que vuelvan a iniciar sesión.
11. Crea las demás cuentas desde Authentication. En el portal integrado, Administración → Usuarios permite asignarles `director` o `cashier` y activar/desactivar su acceso. Las cuentas `cashier` entran en la aplicación independiente de Caja, no en el portal integrado.
12. Carga el inventario desde `supabase/importacion/cargar_inventario_yuyi.sql` si todavía no lo cargaste. Si ya lo importaste, no repitas ese script.
13. Inicia sesión como administración y revisa **Inventario**. El inventario compartido se refleja en la app de solicitante y en caja; solo los artículos de Papelería pueden activarse para venta. Coffee Break y Mantenimiento se registran como existencias de uso interno.

### Habilitar el cambio de correo desde Usuarios

La pantalla **Administración → Usuarios → Editar → Guardar nuevo correo** llama a la Edge Function `actualizar-correo-usuario`. La función comprueba que la sesión pertenezca a un administrador activo, cambia el correo en Supabase Authentication y sincroniza `public.profiles.correo`. Supabase expone las claves necesarias dentro del entorno de la función; la clave secreta no debe copiarse a React ni a `.env.local`.

Para desplegarla, instala/autentica la Supabase CLI y enlaza este repositorio con el proyecto correcto:

```bash
npx supabase login
npx supabase link --project-ref TU_PROJECT_REF
npx supabase functions deploy actualizar-correo-usuario
```

La verificación JWT de la función debe permanecer activada. El cambio de correo administrativo se aplica directamente en Auth, sin confirmación del nuevo correo; verifica la dirección con la persona antes de confirmarlo en la pantalla. Pruébalo primero con una cuenta secundaria.

### Administradora exclusiva de altas y bajas

Para habilitar el acceso limitado de administración de usuarios:

1. Si aún no aplicaste los cambios de roles, ejecuta en orden `202611240001_add_user_manager_role.sql`, `202611240002_user_manager_profiles_policy.sql` y `202611300001_user_manager_can_grant_admin.sql`. Después ejecuta `202612040001_user_manager_can_manage_all_profiles.sql` para que ambos paneles consulten la misma lista de cuentas.
2. Despliega la función segura que crea cuentas, asigna sección a Dirección y bloquea o reactiva el acceso:

   ```bash
   npx supabase functions deploy gestion-usuarios --project-ref osuelflqypebnjvwnuqw
   ```

   La función usa el secreto de Supabase solo en el servidor. No agregues una clave secreta al `.env.local` del navegador. La administradora de usuarios puede editar, dar de baja, reactivar y eliminar cuentas operativas y de Administrador. No puede cambiar su propia cuenta y debe permanecer al menos un Administrador activo; las cuentas con historial vinculado no se pueden eliminar. Al editar o crear un Director, también debe asignarle una sección.
3. Publica las versiones actualizadas de `sistema-papeleria-integrado` y `papeleria-usuarios` en sus respectivos sitios.
4. Entra como administrador principal a **Administración → Usuarios**, edita la cuenta que será la administradora de usuarios y asígnale **Administración de usuarios**. Guarda los cambios.
5. Esa persona inicia sesión en la aplicación independiente `papeleria-usuarios`, donde podrá crear y administrar cuentas operativas y de Administración. Los cambios se guardan en Supabase y se reflejan en los dos paneles.

Para crear la primera cuenta de administración de usuarios, el administrador principal primero debe crearla en Supabase Authentication y luego asignarle el nuevo rol desde el portal. La cuenta nueva queda confirmada al crearla desde el panel; la persona inicia con la contraseña inicial que se establezca en el formulario.

Los formularios de solicitante no requieren cuenta; la base permite que creen solicitudes pendientes, pero no que consulten o cambien solicitudes existentes. Dirección y caja requieren cuenta autenticada y rol. RLS y las funciones SQL limitan las transiciones de estado y descuentan inventario en una transacción. [Guía oficial de RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

Para ubicar los datos por área y encontrar registros mediante consultas guardadas, consulta la [guía de organización de la base de datos](supabase/GUIA_DE_DATOS.md). El [informe de importación](supabase/importacion/REVISION_INVENTARIO.md) explica cómo cargar el inventario y completar los precios.

## Ejecutar localmente

Inicia cada app en una terminal y déjala abierta:

```bash
cd sistema-papeleria-integrado && npm install && npm run dev
```

```bash
cd papeleria-solicitante && npm install && npm run dev
```

```bash
cd papeleria-director && npm install && npm run dev
```

```bash
cd papeleria-caja && npm install && npm run dev
```

También puedes iniciarla desde la carpeta principal con `npm run caja`.

```bash
cd papeleria-notificacion && npm install && npm run dev
```

```bash
cd papeleria-usuarios && npm install && npm run dev
```

Direcciones habituales: portal integrado `http://localhost:5173`, solicitante `http://localhost:5174`, Caja independiente `http://localhost:5175`, director `http://localhost:5176`, consulta de estado `http://localhost:5177` y gestión de usuarios `http://localhost:5178`.

La app de gestión de usuarios se puede desplegar aparte en otro sitio, configurando la carpeta `papeleria-usuarios` como raíz del proyecto y usando las mismas variables públicas de Supabase del `.env.local` principal. Primero despliega las migraciones y la Edge Function `gestion-usuarios`. En Supabase, asigna el rol `user_manager` desde la sección **Usuarios** del portal administrativo. Solo las cuentas activas con ese rol podrán entrar a la app independiente.

Los formularios de papelería, Coffee Break y Mantenimiento guardan en Supabase. Dirección ve las solicitudes en tiempo real y las aprueba o rechaza. Caja recibe las autorizadas, prepara el pedido y registra la entrega; también registra las ventas. El portal integrado administra usuarios, inventario, solicitudes y proveedores. El portal de notificación permite consultar el estado con el folio y el correo usados al enviar la solicitud.

## Credenciales y despliegue

`.env.local` y los demás `.env` están ignorados por Git. Sube solo `.env.example`. En producción, agrega estas variables en la configuración del servicio de despliegue. EmailJS es opcional; sus variables solo se requieren para mandar avisos por correo. No expongas una clave `service_role` en ninguna app web.

Para publicar cada aplicación en Vercel, sigue la [guía de despliegue](DESPLIEGUE_VERCEL.md). El portal integrado cubre Administración y Dirección; la aplicación de Dirección independiente es opcional.
