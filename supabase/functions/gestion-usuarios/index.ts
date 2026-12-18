import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function respuesta(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

async function existeOtroAdminActivo(supabaseAdmin: ReturnType<typeof createClient>, userId: string) {
  const { count, error } = await supabaseAdmin.from('profiles')
    .select('user_id', { count: 'exact', head: true })
    .eq('role', 'admin').eq('activo', true).neq('user_id', userId)
  if (error) return null
  return (count ?? 0) > 0
}

function obtenerClavePorDefecto(variableNueva: string, variableAnterior: string) {
  const conjunto = Deno.env.get(variableNueva)
  if (conjunto) {
    try {
      const claves = JSON.parse(conjunto)
      if (typeof claves.default === 'string') return claves.default
    } catch {
      console.error(`No se pudo interpretar ${variableNueva}.`)
    }
  }
  return Deno.env.get(variableAnterior)
}

const rolesBasicosAdministrables = ['requester', 'director', 'cashier'] as const
const rolesCambioContrasenaPorGestor = [...rolesBasicosAdministrables, 'admin'] as const
const rolesAsignables = [...rolesBasicosAdministrables, 'user_manager', 'admin'] as const
const rolesAdministrablesPorAdmin = [...rolesBasicosAdministrables, 'user_manager', 'admin'] as const
const rolesAdministrablesPorGestor = [...rolesBasicosAdministrables, 'user_manager', 'admin'] as const
const seccionesDirector = ['Kínder', 'Primaria', 'Secundaria', 'Preparatoria'] as const
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return respuesta(405, { error: 'Método no permitido.' })

  const url = Deno.env.get('SUPABASE_URL')
  const publishableKey = obtenerClavePorDefecto('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY')
  const secretKey = obtenerClavePorDefecto('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !publishableKey || !secretKey) {
    console.error('Faltan variables requeridas para la gestión de usuarios.')
    return respuesta(500, { error: 'La función de gestión de usuarios no está configurada en Supabase.' })
  }

  const authorization = request.headers.get('Authorization')
  if (!authorization?.startsWith('Bearer ')) return respuesta(401, { error: 'Inicia sesión para administrar usuarios.' })
  const token = authorization.slice('Bearer '.length)
  const supabaseAuth = createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const supabaseAdmin = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } })

  const { data: authResult, error: authError } = await supabaseAuth.auth.getUser(token)
  if (authError || !authResult.user) return respuesta(401, { error: 'La sesión no es válida. Inicia sesión nuevamente.' })

  const { data: actor, error: actorError } = await supabaseAdmin
    .from('profiles').select('role,activo').eq('user_id', authResult.user.id).maybeSingle()
  if (actorError) {
    console.error('No se pudo validar al administrador de usuarios:', actorError.message)
    return respuesta(500, { error: 'No se pudo verificar el permiso para administrar usuarios.' })
  }
  if (!actor || !['user_manager', 'admin'].includes(actor.role) || actor.activo !== true) {
    return respuesta(403, { error: 'Esta acción requiere una cuenta activa de administración.' })
  }

  let body: Record<string, unknown>
  try { body = await request.json() } catch { return respuesta(400, { error: 'La solicitud no contiene datos válidos.' }) }

  if (body.action === 'create') {
    const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : ''
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''
    const role = typeof body.role === 'string' ? body.role : ''
    const seccionDirector = typeof body.seccionDirector === 'string' ? body.seccionDirector : ''
    if (nombre.length < 2 || nombre.length > 120) return respuesta(400, { error: 'Escribe un nombre de entre 2 y 120 caracteres.' })
    if (email.length > 254 || !emailPattern.test(email)) return respuesta(400, { error: 'Escribe un correo electrónico válido.' })
    if (password.length < 8 || password.length > 128) return respuesta(400, { error: 'La contraseña inicial debe tener al menos 8 caracteres.' })
    const rolesPermitidos = actor.role === 'admin' ? rolesAdministrablesPorAdmin : rolesAsignables
    if (!rolesPermitidos.includes(role as typeof rolesPermitidos[number])) {
      return respuesta(400, { error: actor.role === 'admin'
        ? 'El rol seleccionado no se puede asignar desde este panel.'
        : 'Solo se puede crear una cuenta de solicitante, director, cajero o administrador.' })
    }
    if (role === 'director' && !seccionesDirector.includes(seccionDirector as typeof seccionesDirector[number])) {
      return respuesta(400, { error: 'Selecciona la sección que atenderá esta cuenta de Director.' })
    }

    const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { nombre },
    })
    if (createError || !created.user) {
      const lower = createError?.message.toLowerCase() ?? ''
      const message = lower.includes('already') || lower.includes('registered')
        ? 'Ese correo ya está asociado a una cuenta.'
        : `No se pudo crear la cuenta: ${createError?.message ?? 'respuesta vacía de Supabase Auth.'}`
      return respuesta(400, { error: message })
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({ nombre, correo: email, role, seccion_director: role === 'director' ? seccionDirector : null, activo: true, actualizado_en: new Date().toISOString() })
      .eq('user_id', created.user.id)
      .select('user_id')
      .maybeSingle()
    if (profileError || !profile) {
      console.error('No se pudo asignar el perfil recién creado:', profileError?.message ?? 'No existe el perfil.')
      const { error: rollbackError } = await supabaseAdmin.auth.admin.deleteUser(created.user.id)
      if (rollbackError) console.error('No se pudo revertir la cuenta nueva:', rollbackError.message)
      return respuesta(500, { error: rollbackError
        ? 'La cuenta se creó en Authentication, pero no se pudo asignar su rol ni eliminarla. Revisa el usuario en Supabase.'
        : 'No se pudo asignar el perfil de la cuenta. Se revirtió el alta.' })
    }
    return respuesta(200, { user: { id: created.user.id, nombre, correo: email, rol: role, seccionDirector: role === 'director' ? seccionDirector : null, estatus: 'Activo' } })
  }

  if (body.action === 'change_password') {
    const userId = typeof body.userId === 'string' ? body.userId.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''
    if (!uuidPattern.test(userId)) return respuesta(400, { error: 'Selecciona una cuenta válida.' })
    if (userId === authResult.user.id) return respuesta(403, { error: 'No puedes cambiar tu propia contraseña desde este panel.' })
    if (!password.trim() || password.length < 8 || password.length > 128) {
      return respuesta(400, { error: 'Escribe una contraseña de entre 8 y 128 caracteres.' })
    }

    const { data: target, error: targetError } = await supabaseAdmin
      .from('profiles').select('role').eq('user_id', userId).maybeSingle()
    if (targetError) return respuesta(500, { error: 'No se pudo consultar la cuenta seleccionada.' })
    if (!target) return respuesta(404, { error: 'No se encontró la cuenta seleccionada.' })
    const permitidos = actor.role === 'admin' ? rolesAdministrablesPorAdmin : rolesCambioContrasenaPorGestor
    if (!permitidos.some(rol => rol === target.role)) {
      return respuesta(403, { error: 'No tienes permiso para cambiar la contraseña de esta cuenta.' })
    }

    const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { password })
    if (error) return respuesta(400, { error: 'No se pudo actualizar la contraseña. Prueba con otra que cumpla los requisitos de seguridad.' })
    console.info(JSON.stringify({ action: 'change_password', actorId: authResult.user.id, userId, timestamp: new Date().toISOString() }))
    return respuesta(200, { updated: true })
  }

  if (body.action === 'set_active') {
    const userId = typeof body.userId === 'string' ? body.userId.trim() : ''
    const activo = body.activo
    if (!uuidPattern.test(userId)) return respuesta(400, { error: 'Selecciona una cuenta válida.' })
    if (typeof activo !== 'boolean') return respuesta(400, { error: 'Indica si la cuenta quedará activa o inactiva.' })
    if (userId === authResult.user.id) return respuesta(403, { error: 'No puedes cambiar el acceso de tu propia cuenta desde este panel.' })

    const { data: target, error: targetError } = await supabaseAdmin
      .from('profiles').select('role,activo').eq('user_id', userId).maybeSingle()
    if (targetError) return respuesta(500, { error: 'No se pudo consultar la cuenta seleccionada.' })
    if (!target) return respuesta(404, { error: 'No se encontró la cuenta seleccionada.' })
    if (actor.role !== 'admin' && !rolesAdministrablesPorGestor.includes(target.role as typeof rolesAdministrablesPorGestor[number])) {
      return respuesta(403, { error: 'Este rol está protegido y no se puede activar o dar de baja desde este panel.' })
    }
    if (target.role === 'admin' && target.activo && !activo) {
      const hayOtroAdmin = await existeOtroAdminActivo(supabaseAdmin, userId)
      if (hayOtroAdmin === null) return respuesta(500, { error: 'No se pudo verificar que quede otro administrador activo.' })
      if (!hayOtroAdmin) return respuesta(409, { error: 'Debe permanecer al menos un administrador activo. Crea o activa otra cuenta de Administrador antes de dar esta de baja.' })
    }
    if (target.activo === activo) return respuesta(200, { message: `La cuenta ya está ${activo ? 'activa' : 'inactiva'}.` })

    if (!activo) {
      const { error: banError } = await supabaseAdmin.auth.admin.updateUserById(userId, { ban_duration: '876000h' })
      if (banError) return respuesta(400, { error: `Supabase no pudo bloquear el acceso: ${banError.message}` })
      const { data: updated, error: updateError } = await supabaseAdmin.from('profiles')
        .update({ activo: false, actualizado_en: new Date().toISOString() }).eq('user_id', userId).select('user_id').maybeSingle()
      if (updateError || !updated) {
        const { error: rollbackError } = await supabaseAdmin.auth.admin.updateUserById(userId, { ban_duration: 'none' })
        console.error('No se pudo desactivar el perfil:', updateError?.message ?? 'No se encontró el perfil.')
        return respuesta(500, { error: rollbackError
          ? 'Se bloqueó Auth, pero no se pudo actualizar el perfil ni revertir el bloqueo. Revisa la cuenta en Supabase.'
          : 'No se pudo actualizar el perfil. El bloqueo de acceso se revirtió.' })
      }
    } else {
      const { data: updated, error: updateError } = await supabaseAdmin.from('profiles')
        .update({ activo: true, actualizado_en: new Date().toISOString() }).eq('user_id', userId).select('user_id').maybeSingle()
      if (updateError || !updated) return respuesta(500, { error: 'No se pudo reactivar el perfil de la cuenta.' })
      const { error: unbanError } = await supabaseAdmin.auth.admin.updateUserById(userId, { ban_duration: 'none' })
      if (unbanError) {
        const { error: rollbackError } = await supabaseAdmin.from('profiles').update({ activo: false }).eq('user_id', userId)
        console.error('No se pudo retirar el bloqueo de Auth:', unbanError.message)
        return respuesta(500, { error: rollbackError
          ? 'El perfil se activó, pero Auth no pudo desbloquearse ni se pudo revertir. Revisa la cuenta en Supabase.'
          : 'No se pudo desbloquear Auth. El perfil se mantuvo inactivo.' })
      }
    }
    return respuesta(200, { message: `Cuenta ${activo ? 'reactivada' : 'dada de baja'} correctamente.` })
  }

  if (body.action === 'update') {
    const userId = typeof body.userId === 'string' ? body.userId.trim() : ''
    const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : ''
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const role = typeof body.role === 'string' ? body.role : ''
    const seccionDirector = typeof body.seccionDirector === 'string' ? body.seccionDirector : ''
    if (!uuidPattern.test(userId)) return respuesta(400, { error: 'Selecciona una cuenta válida.' })
    if (userId === authResult.user.id) return respuesta(403, { error: 'No puedes editar tu propia cuenta desde este panel.' })
    if (nombre.length < 2 || nombre.length > 120) return respuesta(400, { error: 'Escribe un nombre de entre 2 y 120 caracteres.' })
    if (email.length > 254 || !emailPattern.test(email)) return respuesta(400, { error: 'Escribe un correo electrónico válido.' })
    const rolesEditables = actor.role === 'admin' ? rolesAdministrablesPorAdmin : rolesAdministrablesPorGestor
    if (!rolesEditables.includes(role as typeof rolesEditables[number])) {
      return respuesta(400, { error: 'El rol seleccionado no se puede asignar desde este panel.' })
    }
    if (role === 'director' && !seccionesDirector.includes(seccionDirector as typeof seccionesDirector[number])) {
      return respuesta(400, { error: 'Selecciona la sección que atenderá esta cuenta de Director.' })
    }

    const { data: target, error: targetError } = await supabaseAdmin
      .from('profiles').select('role,nombre,correo,activo,seccion_director').eq('user_id', userId).maybeSingle()
    if (targetError) return respuesta(500, { error: 'No se pudo consultar la cuenta seleccionada.' })
    if (!target) return respuesta(404, { error: 'No se encontró la cuenta seleccionada.' })
    if (actor.role !== 'admin' && !rolesAdministrablesPorGestor.includes(target.role as typeof rolesAdministrablesPorGestor[number])) {
      return respuesta(403, { error: 'Esta cuenta está protegida y no se puede editar desde este panel.' })
    }
    if (target.role === 'admin' && target.activo && role !== 'admin') {
      const hayOtroAdmin = await existeOtroAdminActivo(supabaseAdmin, userId)
      if (hayOtroAdmin === null) return respuesta(500, { error: 'No se pudo verificar que quede otro administrador activo.' })
      if (!hayOtroAdmin) return respuesta(409, { error: 'Debe permanecer al menos un administrador activo. Crea otra cuenta de Administrador antes de cambiar este rol.' })
    }

    const correoAnterior = target.correo
    if (email !== correoAnterior) {
      const { error: authUpdateError } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        email,
        email_confirm: true,
      })
      if (authUpdateError) {
        const lower = authUpdateError.message.toLowerCase()
        return respuesta(400, { error: lower.includes('already') || lower.includes('registered')
          ? 'Ese correo ya está asociado a otra cuenta.'
          : `No se pudo actualizar el correo de inicio de sesión: ${authUpdateError.message}` })
      }
    }

    const { data: updated, error: updateError } = await supabaseAdmin.from('profiles')
      .update({ nombre, correo: email, role, seccion_director: role === 'director' ? seccionDirector : null, actualizado_en: new Date().toISOString() })
      .eq('user_id', userId).select('user_id').maybeSingle()
    if (updateError || !updated) {
      if (email !== correoAnterior) {
        const { error: rollbackError } = await supabaseAdmin.auth.admin.updateUserById(userId, {
          email: correoAnterior,
          email_confirm: true,
        })
        if (rollbackError) console.error('No se pudo revertir el correo de Auth:', rollbackError.message)
      }
      console.error('No se pudo actualizar el perfil:', updateError?.message ?? 'No existe el perfil.')
      return respuesta(500, { error: 'No se pudo guardar el perfil. Si cambiaste el correo, se intentó restaurar el anterior.' })
    }

    return respuesta(200, { user: { id: userId, nombre, correo: email, rol: role, seccionDirector: role === 'director' ? seccionDirector : null, estatus: target.activo ? 'Activo' : 'Inactivo' } })
  }

  if (body.action === 'delete') {
    const userId = typeof body.userId === 'string' ? body.userId.trim() : ''
    if (!uuidPattern.test(userId)) return respuesta(400, { error: 'Selecciona una cuenta válida.' })
    if (userId === authResult.user.id) return respuesta(403, { error: 'No puedes eliminar tu propia cuenta desde este panel.' })

    const { data: target, error: targetError } = await supabaseAdmin
      .from('profiles').select('role,activo').eq('user_id', userId).maybeSingle()
    if (targetError) return respuesta(500, { error: 'No se pudo consultar la cuenta seleccionada.' })
    if (!target) return respuesta(404, { error: 'No se encontró la cuenta seleccionada.' })
    if (actor.role !== 'admin' && !rolesAdministrablesPorGestor.includes(target.role as typeof rolesAdministrablesPorGestor[number])) {
      return respuesta(403, { error: 'Tu rol no puede eliminar esta cuenta protegida.' })
    }
    if (target.role === 'admin' && target.activo) {
      const hayOtroAdmin = await existeOtroAdminActivo(supabaseAdmin, userId)
      if (hayOtroAdmin === null) return respuesta(500, { error: 'No se pudo verificar que quede otro administrador activo.' })
      if (!hayOtroAdmin) return respuesta(409, { error: 'Debe permanecer al menos un administrador activo. Crea otra cuenta de Administrador antes de eliminar esta.' })
    }

    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId)
    if (deleteError) {
      console.error('No se pudo eliminar la cuenta:', deleteError.code, deleteError.message)
      const [ventas, movimientos] = await Promise.all([
        supabaseAdmin.from('ventas').select('cajero_id', { count: 'exact', head: true }).eq('cajero_id', userId),
        supabaseAdmin.from('inventario_movimientos').select('actor_id', { count: 'exact', head: true }).eq('actor_id', userId),
      ])
      const vinculados: string[] = []
      if (ventas.count) vinculados.push('Ventas: ' + ventas.count)
      if (movimientos.count) vinculados.push('Movimientos de inventario: ' + movimientos.count)
      if (vinculados.length) {
        return respuesta(409, { error: `La cuenta tiene historial vinculado. ${vinculados.join('. ')}. Para retirar el acceso y conservar el historial, elige ⋮ → Desactivar cuenta.` })
      }
      return respuesta(500, { error: 'Supabase no pudo eliminar la cuenta. Revisa los registros de Auth y Postgres a la hora del intento para identificar el motivo.' })
    }
    return respuesta(200, { message: 'La cuenta se eliminó correctamente.' })
  }

  return respuesta(400, { error: 'Acción no reconocida.' })
})
