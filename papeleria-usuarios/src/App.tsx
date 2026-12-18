import { useEffect, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import logo from './assets/fjr-sinfondo.png'
import { supabase, supabaseConfigError } from './lib/supabase'
import { GestionUsuarios, type EdicionCuenta, type NuevaCuenta } from './pages/GestionUsuarios'
import type { Usuario } from './types'

const rolesAdministrables = ['requester', 'director', 'cashier', 'user_manager', 'admin']

export default function App() {
  const [autorizada, setAutorizada] = useState(false)
  const [usuarioActualId, setUsuarioActualId] = useState('')
  const [cargando, setCargando] = useState(true)
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [mostrarContrasena, setMostrarContrasena] = useState(false)
  const [iniciando, setIniciando] = useState(false)
  const [errorAcceso, setErrorAcceso] = useState('')
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [errorLista, setErrorLista] = useState('')
  const [actualizar, setActualizar] = useState(0)

  useEffect(() => {
    const client = supabase
    if (!client) { setCargando(false); return }
    let activa = true
    const validar = async (session: Session | null) => {
      if (!session) {
        if (activa) { setAutorizada(false); setUsuarioActualId(''); setCargando(false) }
        return
      }
      const { data, error } = await client.from('profiles').select('role,activo,seccion_director').eq('user_id', session.user.id).maybeSingle()
      if (!activa) return
      if (error || !data || !data.activo || !['user_manager', 'admin'].includes(data.role)) {
        setAutorizada(false)
        setErrorAcceso(error
          ? `No se pudo verificar el perfil de acceso: ${error.message}`
          : !data
            ? 'La cuenta inició sesión, pero no tiene un perfil en public.profiles.'
            : !data.activo
              ? 'Esta cuenta está inactiva. Pide a un administrador que la active.'
              : `El rol actual (${data.role}) no tiene acceso a Gestión de usuarios. Se requiere Administrador o Administración de usuarios.`)
        setCargando(false)
        await client.auth.signOut()
        return
      }
      setAutorizada(true)
      setUsuarioActualId(session.user.id)
      setErrorAcceso('')
      setCargando(false)
    }
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => { window.setTimeout(() => void validar(session), 0) })
    void client.auth.getSession().then(({ data }) => validar(data.session))
    return () => { activa = false; subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    const client = supabase
    if (!client || !autorizada) return
    let activa = true
    const cargar = async () => {
      const { data, error } = await client.from('profiles')
        .select('user_id,nombre,correo,role,activo,seccion_director')
        .in('role', rolesAdministrables)
        .order('nombre')
      if (!activa) return
      if (error) { setErrorLista(`No se pudo cargar el personal: ${error.message}`); return }
      setUsuarios((data || []).map((perfil: any) => ({
        id: perfil.user_id,
        nombre: perfil.nombre,
        correo: perfil.correo,
        rol: perfil.role,
        seccionDirector: perfil.seccion_director || null,
        estatus: perfil.activo ? 'Activo' : 'Inactivo',
      })))
      setErrorLista('')
    }
    void cargar()
    const channel = client.channel('gestion-usuarios-perfiles')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => void cargar())
      .subscribe()
    return () => { activa = false; void client.removeChannel(channel) }
  }, [autorizada, actualizar])

  const entrar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorAcceso('')
    if (!supabase) { setErrorAcceso('Configura Supabase en el archivo .env.local de la carpeta principal.'); return }
    setIniciando(true)
    const { error } = await supabase.auth.signInWithPassword({ email: correo.trim(), password: contrasena })
    if (error) setErrorAcceso('No se pudo iniciar sesión. Verifica el correo y la contraseña.')
    setIniciando(false)
  }

  const errorFuncion = async (error: any, operacion: string) => {
    const contexto = error?.context
    if (contexto && typeof contexto.json === 'function') {
      try { const cuerpo = await contexto.json(); if (typeof cuerpo.error === 'string') return cuerpo.error } catch { /* Usar el mensaje general. */ }
    }
    return `${operacion}: ${error?.message || 'error desconocido'}`
  }

  const crear = async (cuenta: NuevaCuenta): Promise<string | null> => {
    if (!supabase) return 'No hay conexión con Supabase.'
    const { data, error } = await supabase.functions.invoke('gestion-usuarios', {
      body: { action: 'create', nombre: cuenta.nombre, email: cuenta.correo, password: cuenta.contrasena, role: cuenta.rol, seccionDirector: cuenta.seccionDirector },
    })
    if (error) return errorFuncion(error, 'No se pudo crear la cuenta')
    if (data?.error) return String(data.error)
    if (!data?.user?.id) return 'Supabase no devolvió la cuenta creada.'
    const nuevo: Usuario = { id: data.user.id, nombre: data.user.nombre, correo: data.user.correo, rol: data.user.rol, seccionDirector: data.user.seccionDirector || null, estatus: 'Activo' }
    setUsuarios(actuales => [nuevo, ...actuales.filter(usuario => usuario.id !== nuevo.id)])
    return null
  }

  const cambiarEstado = async (id: string, activo: boolean): Promise<string | null> => {
    if (!supabase) return 'No hay conexión con Supabase.'
    const { data, error } = await supabase.functions.invoke('gestion-usuarios', { body: { action: 'set_active', userId: id, activo } })
    if (error) return errorFuncion(error, 'No se pudo cambiar el acceso')
    if (data?.error) return String(data.error)
    setUsuarios(actuales => actuales.map(usuario => usuario.id === id ? { ...usuario, estatus: activo ? 'Activo' : 'Inactivo' } : usuario))
    return null
  }

  const editar = async (id: string, cuenta: EdicionCuenta): Promise<string | null> => {
    if (!supabase) return 'No hay conexión con Supabase.'
    const { data, error } = await supabase.functions.invoke('gestion-usuarios', {
      body: { action: 'update', userId: id, nombre: cuenta.nombre, email: cuenta.correo, role: cuenta.rol, seccionDirector: cuenta.seccionDirector },
    })
    if (error) return errorFuncion(error, 'No se pudo actualizar la cuenta')
    if (data?.error) return String(data.error)
    if (!data?.user?.id) return 'Supabase no devolvió la cuenta actualizada.'
    const actualizada: Usuario = { id: data.user.id, nombre: data.user.nombre, correo: data.user.correo, rol: data.user.rol, seccionDirector: data.user.seccionDirector || null, estatus: data.user.estatus }
    setUsuarios(actuales => actuales.map(usuario => usuario.id === id ? actualizada : usuario))
    return null
  }

  const cambiarMiContrasena = async (actual: string, password: string): Promise<string | null> => {
    if (!supabase) return 'No hay conexión con Supabase.'
    const { error } = await supabase.auth.updateUser({ current_password: actual, password })
    if (!error) return null
    if (error.code === 'reauthentication_needed') return 'Vuelve a iniciar sesión antes de cambiar tu contraseña.'
    if (error.code === 'weak_password') return 'Elige una contraseña más segura.'
    return 'No se pudo cambiar tu contraseña. Verifica la contraseña actual y vuelve a intentarlo.'
  }

  const cambiarContrasena = async (userId: string, password: string): Promise<string | null> => {
    if (!supabase) return 'No hay conexión con Supabase.'
    const { data, error } = await supabase.functions.invoke('gestion-usuarios', {
      body: { action: 'change_password', userId, password },
    })
    if (error) return errorFuncion(error, 'No se pudo cambiar la contraseña')
    return data?.updated === true ? null : 'No se pudo confirmar el cambio de contraseña.'
  }

  const eliminar = async (id: string): Promise<string | null> => {
    if (!supabase) return 'No hay conexión con Supabase.'
    const { data, error } = await supabase.functions.invoke('gestion-usuarios', { body: { action: 'delete', userId: id } })
    if (error) return errorFuncion(error, 'No se pudo eliminar la cuenta')
    if (data?.error) return String(data.error)
    setUsuarios(actuales => actuales.filter(usuario => usuario.id !== id))
    return null
  }

  const salir = async () => {
    await supabase?.auth.signOut()
    setAutorizada(false)
    setContrasena('')
  }

  if (cargando) return <main className="access-screen"><p role="status">Verificando acceso…</p></main>
  if (!autorizada) return <main className="access-screen">
    <section className="login-card">
      <div className="login-brand"><img src={logo} alt="Colegio Félix de Jesús Rougier" /><span>PAPELERÍA · COLEGIO FÉLIX DE JESÚS ROUGIER</span></div>
      <span className="eyebrow">GESTIÓN DE USUARIOS</span>
      <h1>Bienvenida</h1>
      <p className="login-description">Inicia sesión para dar de alta o baja cuentas del personal.</p>
      {supabaseConfigError && <p className="form-message error" role="alert">Configura VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en el .env.local principal.</p>}
      <form onSubmit={entrar}>
        <label>Correo electrónico<input type="email" autoComplete="username" required value={correo} onChange={event => setCorreo(event.target.value)} /></label>
        <label>Contraseña<span className="password-field"><input id="users-login-password" type={mostrarContrasena ? 'text' : 'password'} autoComplete="current-password" required value={contrasena} onChange={event => setContrasena(event.target.value)} /><button className="password-toggle" type="button" aria-controls="users-login-password" aria-pressed={mostrarContrasena} onClick={() => setMostrarContrasena(actual => !actual)}>{mostrarContrasena ? 'Ocultar' : 'Mostrar'}</button></span></label>
        <button className="button-primary" disabled={iniciando || !supabase}>{iniciando ? 'Iniciando sesión…' : 'Iniciar sesión'}</button>
        {errorAcceso && <p className="form-message error" role="alert">{errorAcceso}</p>}
      </form>
      <small className="login-footnote">Acceso para Administración de usuarios y Administradores.</small>
    </section>
  </main>

  return <div className="manager-app">
    <header className="manager-topbar">
      <div className="manager-brand"><img src={logo} alt="Colegio Félix de Jesús Rougier" /><strong>PAPELERÍA - COLEGIO FÉLIX DE JESÚS ROUGIER</strong></div>
      <div className="manager-header-actions"><span>Administración · Gestión de usuarios</span><button className="logout-button" onClick={() => void salir()}>Cerrar sesión</button></div>
    </header>
    <main className="manager-main">
      {errorLista && <p className="user-manager-message error" role="alert">{errorLista} <button onClick={() => setActualizar(valor => valor + 1)}>Actualizar lista</button></p>}
    <GestionUsuarios key={usuarioActualId} cambiarMiContrasena={cambiarMiContrasena} usuarios={usuarios} usuarioActualId={usuarioActualId} crear={crear} cambiarEstado={cambiarEstado} cambiarContrasena={cambiarContrasena} editar={editar} eliminar={eliminar} recargar={() => setActualizar(valor => valor + 1)} />
    </main>
  </div>
}
