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

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (request.method !== 'POST') {
    return respuesta(405, { error: 'Método no permitido.' })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const publishableKey = obtenerClavePorDefecto('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY')
  const serviceRoleKey = obtenerClavePorDefecto('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !publishableKey || !serviceRoleKey) {
    console.error('Faltan variables requeridas para actualizar correos.')
    return respuesta(500, { error: 'La función no está configurada correctamente en Supabase.' })
  }

  const authorization = request.headers.get('Authorization')
  if (!authorization?.startsWith('Bearer ')) {
    return respuesta(401, { error: 'Inicia sesión como administrador para cambiar correos.' })
  }

  const token = authorization.slice('Bearer '.length)
  const supabaseAuth = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: actorResult, error: actorError } = await supabaseAuth.auth.getUser(token)
  if (actorError || !actorResult.user) {
    return respuesta(401, { error: 'Tu sesión no es válida. Inicia sesión nuevamente.' })
  }

  const { data: actorProfile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('role,activo')
    .eq('user_id', actorResult.user.id)
    .maybeSingle()
  if (profileError) {
    console.error('No se pudo verificar el rol del administrador:', profileError.message)
    return respuesta(500, { error: 'No se pudo verificar el permiso de administrador.' })
  }
  if (actorProfile?.role !== 'admin' || actorProfile.activo !== true) {
    return respuesta(403, { error: 'Solo un administrador activo puede cambiar correos de usuarios.' })
  }

  let body: { userId?: unknown; newEmail?: unknown }
  try {
    body = await request.json()
  } catch {
    return respuesta(400, { error: 'La solicitud no contiene datos válidos.' })
  }

  const userId = typeof body.userId === 'string' ? body.userId.trim() : ''
  const newEmail = typeof body.newEmail === 'string' ? body.newEmail.trim().toLowerCase() : ''
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!uuidPattern.test(userId)) return respuesta(400, { error: 'Selecciona una cuenta válida.' })
  if (newEmail.length > 254 || !emailPattern.test(newEmail)) {
    return respuesta(400, { error: 'Escribe un correo electrónico válido.' })
  }

  const { data: targetResult, error: targetError } = await supabaseAdmin.auth.admin.getUserById(userId)
  if (targetError || !targetResult.user?.email) {
    return respuesta(404, { error: 'No se encontró la cuenta seleccionada en Supabase Authentication.' })
  }
  const previousEmail = targetResult.user.email
  if (previousEmail.toLowerCase() === newEmail) {
    return respuesta(400, { error: 'El nuevo correo debe ser distinto al actual.' })
  }

  const { error: authUpdateError } = await supabaseAdmin.auth.admin.updateUserById(userId, { email: newEmail })
  if (authUpdateError) {
    console.error('Supabase Auth no pudo cambiar el correo:', authUpdateError.message)
    const message = authUpdateError.message.toLowerCase().includes('already') || authUpdateError.message.toLowerCase().includes('registered')
      ? 'Ese correo ya está asociado a otra cuenta.'
      : `Supabase no pudo cambiar el correo: ${authUpdateError.message}`
    return respuesta(400, { error: message })
  }

  const { data: updatedProfile, error: profileUpdateError } = await supabaseAdmin
    .from('profiles')
    .update({ correo: newEmail, actualizado_en: new Date().toISOString() })
    .eq('user_id', userId)
    .select('user_id')
    .maybeSingle()
  if (profileUpdateError || !updatedProfile) {
    console.error('No se pudo sincronizar profiles.correo:', profileUpdateError?.message ?? 'No existe el perfil de la cuenta.')
    const { error: rollbackError } = await supabaseAdmin.auth.admin.updateUserById(userId, { email: previousEmail })
    if (rollbackError) {
      console.error('Tampoco se pudo revertir el correo de Auth:', rollbackError.message)
      return respuesta(500, { error: 'Auth cambió el correo, pero el perfil no se sincronizó y no fue posible revertirlo. Revisa el usuario en Supabase.' })
    }
    return respuesta(500, { error: 'No se pudo sincronizar el perfil. Se revirtió el cambio de correo de acceso.' })
  }

  return respuesta(200, { message: `Correo actualizado a ${newEmail}.`, userId, newEmail })
})
