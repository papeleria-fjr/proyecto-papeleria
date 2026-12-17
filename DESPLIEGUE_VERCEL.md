# Publicar el Sistema de Papelería en Vercel

El repositorio contiene varias aplicaciones Vite independientes. En Vercel crea un proyecto por aplicación, todos conectados al mismo repositorio de GitHub. Así cada módulo tendrá su propia dirección y podrá actualizarse cuando se publique una nueva versión.

## Aplicaciones

| Uso | Directorio raíz en Vercel |
| --- | --- |
| Administración y dirección | `sistema-papeleria-integrado` |
| Solicitudes públicas | `papeleria-solicitante` |
| Caja | `papeleria-caja` |
| Gestión de usuarios | `papeleria-usuarios` |
| Dirección independiente (opcional) | `papeleria-director` |

El portal integrado ya administra las solicitudes de Dirección. Publica `papeleria-director` aparte solo si el colegio quiere que Dirección tenga una dirección independiente.

## 1. Sube la versión actual a GitHub

En Vercel elige **Add New → Project**, importa el repositorio `proyecto-papeleria` y selecciona la rama `main`. Vercel construye desde GitHub, así que antes confirma en VS Code que los cambios locales que quieres publicar estén guardados, revisados y subidos a esa rama. No publiques `.env.local`.

## 2. Crea los proyectos de Vercel

Importa el mismo repositorio una vez por cada aplicación de la tabla. En cada proyecto configura:

- **Framework Preset:** Vite.
- **Root Directory:** la carpeta de la aplicación correspondiente.
- **Build Command:** `npm run build`.
- **Output Directory:** `dist`.
- **Install Command:** `npm install`.
- En las opciones del directorio raíz, permite incluir archivos de fuera de esa carpeta durante la compilación. Las apps importan `shared/consistencia-visual.css` desde la raíz del repositorio.

Vercel admite varios proyectos conectados a un monorepo y permite incluir archivos compartidos que están fuera del directorio raíz ([guía de monorepos](https://vercel.com/docs/monorepos/monorepo-faq)).

## 3. Configura variables de entorno

En **Settings → Environment Variables**, agrega estas variables para cada proyecto. Usa los valores públicos correspondientes al proyecto de Supabase del colegio:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

En `sistema-papeleria-integrado` y `papeleria-caja` agrega también las variables de EmailJS para los avisos por correo:

```text
VITE_EMAILJS_SERVICE_ID
VITE_EMAILJS_TEMPLATE_ID
VITE_EMAILJS_PUBLIC_KEY
```

Configúralas para **Production**, **Preview** y **Development** según el uso que necesites, guarda los cambios y vuelve a desplegar. Las variables que empiezan por `VITE_` llegan al navegador: usa solo la clave publicable de Supabase y la clave pública de EmailJS. Nunca agregues `service_role`, claves secretas ni contraseñas en Vercel como variables `VITE_`.

## 4. Permite las direcciones públicas

Después del primer despliegue, copia las direcciones `*.vercel.app` generadas y:

1. En Supabase abre **Authentication → URL Configuration** y agrega las direcciones de los módulos que requieren inicio de sesión a **Redirect URLs**. Define como **Site URL** la dirección principal de Administración.
2. En EmailJS autoriza las direcciones de Administración y Caja para que el navegador pueda enviar notificaciones.
3. Mantén desplegada la Edge Function `gestion-usuarios` y aplicadas las migraciones actuales de Supabase.

## 5. Comprueba el uso real

Abre cada dirección y verifica: envío público de solicitud, aprobación de Dirección, preparación y entrega en Caja, correo al solicitante y acceso de Gestión de usuarios. Haz una prueba con cuentas y solicitudes de prueba antes de entregar los enlaces al personal.

## Nota de publicación

Publicar Vercel no migra ni copia los datos de Supabase: las apps seguirán usando la base configurada en `VITE_SUPABASE_URL`. Los cambios de código en GitHub generan nuevos despliegues automáticamente ([despliegue desde Git](https://vercel.com/docs/deployments)).
