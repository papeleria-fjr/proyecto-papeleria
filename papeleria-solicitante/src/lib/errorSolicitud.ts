type ErrorSupabase = {
  code?: string
  message?: string
  details?: string
  hint?: string
}

export function explicarErrorSolicitud(error: unknown) {
  const dato = (error && typeof error === 'object' ? error : {}) as ErrorSupabase
  const codigo = dato.code ? `Código ${dato.code}. ` : ''
  const mensaje = dato.message || (error instanceof Error ? error.message : '') || 'Error desconocido.'
  const detalles = dato.details ? ` Detalles: ${dato.details}` : ''
  const sugerencia = dato.hint ? ` Sugerencia de Supabase: ${dato.hint}` : ''
  const permiso = dato.code === '42501'
    ? ' Supabase rechazó el registro por permisos o por la política RLS. Comprueba que aplicaste la migración 202611250003_coffee_break_without_catalog.sql en el proyecto conectado.'
    : ''
  return `${codigo}${mensaje}${detalles}${sugerencia}${permiso}`
}
