# Caja — Sistema de Papelería

Aplicación independiente para registrar ventas, preparar pedidos autorizados y consultar las ventas del día. Comparte la misma base de datos Supabase con el portal administrativo.

## Iniciar

Desde la carpeta principal del repositorio:

```bash
npm run caja
```

O desde esta carpeta:

```bash
npm install
npm run dev
```

Vite abre Caja en `http://localhost:5175`. La app lee la configuración pública de Supabase del archivo `.env.local` de la carpeta principal.

Inicia sesión con una cuenta activa cuyo rol sea `cashier` (cajero). La cuenta puede crearse y administrarse desde el portal de administración.

## Aviso por correo cuando el pedido está listo

Al pasar un pedido de **Preparando** a **Listo para entregar**, Caja envía un correo al correo capturado en la solicitud. Si falla el envío, el pedido permanece listo y aparece la opción **Reenviar aviso**.

1. En EmailJS, crea un servicio de correo y una plantilla. En la plantilla configura **To Email** como `{{to_email}}` y **To Name** como `{{to_name}}`.
2. Usa el asunto `Pedido {{folio}} listo para recoger` y este cuerpo:

   ```text
   Hola {{to_name}},

   {{mensaje}}

   Folio: {{folio}}
   Materiales solicitados:
   {{materiales}}

   Puedes pasar a recoger tu pedido en la papelería escolar.
   ```

3. Copia el Service ID, Template ID y Public Key de EmailJS al `.env.local` de la carpeta principal del repositorio:

   ```dotenv
   VITE_EMAILJS_SERVICE_ID=tu_service_id
   VITE_EMAILJS_TEMPLATE_ID=tu_template_id
   VITE_EMAILJS_PUBLIC_KEY=tu_public_key
   ```

4. Autoriza en EmailJS el dominio desde el que se servirá Caja. Para pruebas locales, autoriza `localhost`.
5. Reinicia Vite con `npm run caja` para que lea las variables. Usa una solicitud de prueba con un correo real.

Solo se utiliza la **Public Key** de EmailJS en el navegador; no coloques claves privadas ni `service_role` en estas variables. El aviso se intenta al marcar el pedido como listo y puede reenviarse mientras siga en ese estado.
