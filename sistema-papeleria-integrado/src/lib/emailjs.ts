type AvisoSolicitud = {
  email: string
  nombre: string
  folio: string
  materiales: string
  mensaje: string
}

export async function enviarAvisoSolicitud(aviso: AvisoSolicitud) {
  const { VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, VITE_EMAILJS_PUBLIC_KEY } = import.meta.env
  if (!VITE_EMAILJS_SERVICE_ID || !VITE_EMAILJS_TEMPLATE_ID || !VITE_EMAILJS_PUBLIC_KEY) {
    throw new Error('Falta configurar EmailJS en el .env.local principal.')
  }
  if (!aviso.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(aviso.email.trim())) {
    throw new Error('La solicitud no tiene un correo válido del solicitante.')
  }
  const respuesta = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: VITE_EMAILJS_SERVICE_ID,
      template_id: VITE_EMAILJS_TEMPLATE_ID,
      user_id: VITE_EMAILJS_PUBLIC_KEY,
      template_params: {
        to_email: aviso.email.trim(),
        to_name: aviso.nombre,
        folio: aviso.folio,
        materiales: aviso.materiales,
        mensaje: aviso.mensaje,
      },
    }),
  })
  if (!respuesta.ok) {
    const detalle = await respuesta.text()
    throw new Error(detalle || 'EmailJS no aceptó el envío. Revisa la plantilla y el servicio.')
  }
}
