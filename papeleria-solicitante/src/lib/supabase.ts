import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

export const supabase = (url && key ? createClient(url, key, {
  // Este portal es público y no inicia sesión: las solicitudes invitadas deben
  // usar el rol anon aunque el navegador haya guardado una sesión anterior.
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
}) : null) as SupabaseClient

export const supabaseConfigError = !url || !key
