# Avisos por correo a solicitantes

Copia `.env.example` a `.env.local` y completa los tres valores desde tu cuenta de EmailJS. Reinicia Vite después de cambiarlos.

```dotenv
VITE_EMAILJS_SERVICE_ID=
VITE_EMAILJS_TEMPLATE_ID=
VITE_EMAILJS_PUBLIC_KEY=
```

Configura la plantilla del servicio:

- To Email (destinatario): `{{to_email}}`. No uses el correo del director ni un destinatario fijo.
- To Name: `{{to_name}}`.
- Asunto recomendado: `Actualización de solicitud {{folio}}`.
- Deja CC y BCC vacíos si el aviso debe llegar únicamente al solicitante.

Contenido:

```text
Hola {{to_name}},

{{mensaje}}

Folio: {{folio}}
Detalles de la solicitud:
{{materiales}}
```

El portal de Caja envía el aviso de papelería cuando el pedido cambia a **Listo para entregar**. En el portal integrado, Coffee Break y Mantenimiento envían el aviso al autorizar la solicitud; en ese flujo, autorizar significa que el material requerido ya está listo. Si falla el correo, el cambio de estado se conserva y el detalle autorizado permite reenviar el aviso.

Las variables `VITE_` se incluyen en el navegador; usa únicamente la clave pública de EmailJS. No agregues claves privadas al frontend.

Documentación del método utilizado: https://www.emailjs.com/docs/sdk/send/
