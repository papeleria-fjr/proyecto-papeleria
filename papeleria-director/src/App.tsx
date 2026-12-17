import { useEffect, useState, type FormEvent } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase, supabaseConfigError } from './lib/supabase'
import { DirectorTemplate } from './templates/DirectorTemplate'
import type { Pedido } from './types'
import logoColegio from './assets/fjr-sinfondo.png'
import type { SeccionDirector } from './types'

type Perfil = { role: 'admin' | 'director' | 'cashier' | 'requester'; activo: boolean; nombre: string; seccion_director: SeccionDirector | null }

export default function App() {
  const [usuario,setUsuario]=useState<User|null>(null)
  const [perfil,setPerfil]=useState<Perfil|null>(null)
  const [correo,setCorreo]=useState('')
  const [contrasena,setContrasena]=useState('')
  const [mostrarContrasena,setMostrarContrasena]=useState(false)
  const [pedidos,setPedidos]=useState<Pedido[]>([])
  const [error,setError]=useState('')
  const [cargando,setCargando]=useState(true)
  const [iniciando,setIniciando]=useState(false)
  const [refrescar,setRefrescar]=useState(0)

  useEffect(()=>{
    if(!supabase){setCargando(false);return}
    let activo=true
    const validar=async(session:Session|null)=>{
      if(!session){if(activo){setUsuario(null);setPerfil(null);setCargando(false)}return}
      const {data,error:perfilError}=await supabase.from('profiles').select('role,activo,nombre,seccion_director').eq('user_id',session.user.id).maybeSingle()
      if(!activo)return
      if(perfilError||!data||!data.activo||!['director','admin'].includes(data.role)){
        setUsuario(null);setPerfil(null);setCargando(false);setError('Esta cuenta no tiene acceso al panel de dirección.')
        await supabase.auth.signOut()
        return
      }
      if(data.role === 'director' && !data.seccion_director){
        setUsuario(null);setPerfil(null);setCargando(false);setError('Tu cuenta de Dirección aún no tiene una sección asignada. Pide a Administración que seleccione Kínder, Primaria, Secundaria o Preparatoria en Usuarios.')
        await supabase.auth.signOut()
        return
      }
      setUsuario(session.user);setPerfil(data as Perfil);setError('');setCargando(false)
    }
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_evento,session)=>{window.setTimeout(()=>void validar(session),0)})
    void supabase.auth.getSession().then(({data})=>validar(data.session))
    return()=>{activo=false;subscription.unsubscribe()}
  },[])

  useEffect(()=>{
    if(!supabase||!perfil)return
    let activo=true
    const cargar=async()=>{
      const {data,error:consultaError}=await supabase.from('solicitudes').select('id,folio,tipo,solicitante_nombre,solicitante_correo,seccion,materiales,estado,creado_en').eq('tipo','papeleria').order('creado_en',{ascending:false})
      if(!activo)return
      if(consultaError){setError(`No se pudieron cargar las solicitudes: ${consultaError.message}`);return}
      setPedidos((data||[]).map((row:any)=>{const materiales=Array.isArray(row.materiales)?row.materiales:[];return{id:row.id,folio:row.folio,solicitante:{nombre:row.solicitante_nombre,correo:row.solicitante_correo,seccion:row.seccion},materiales,cantidades:Object.fromEntries(materiales.filter((m:any)=>m.producto_id).map((m:any)=>[Number(m.producto_id),Number(m.cantidad)])),estado:row.estado,fecha:new Intl.DateTimeFormat('es-MX',{dateStyle:'long',timeStyle:'short'}).format(new Date(row.creado_en))}}))
      setError('')
    }
    void cargar()
    const canal=supabase.channel('director-solicitudes').on('postgres_changes',{event:'*',schema:'public',table:'solicitudes'},()=>void cargar()).subscribe()
    const respaldo=window.setInterval(()=>void cargar(),30000)
    return()=>{activo=false;window.clearInterval(respaldo);void supabase.removeChannel(canal)}
  },[perfil,refrescar])

  const iniciar=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();setError('')
    if(!supabase){setError('Falta configurar la conexión con Supabase en .env.local.');return}
    setIniciando(true)
    const {error}=await supabase.auth.signInWithPassword({email:correo.trim(),password:contrasena})
    if(error)setError('No se pudo iniciar sesión. Revisa el correo y la contraseña de tu cuenta autorizada.')
    setIniciando(false)
  }
  const cambiar=async(p:Pedido,estado:Pedido['estado'])=>{
    if(!supabase)return
    const {error}=await supabase.rpc('cambiar_estado_solicitud',{p_solicitud_id:p.id,p_estado_nuevo:estado})
    if(error){setError(`No se pudo actualizar ${p.folio}: ${error.message}`);return}
    setRefrescar(x=>x+1)
  }
  if(cargando)return <main className="director-auth-screen"><p role="status">Verificando acceso…</p></main>
  if(!usuario||!perfil)return <main className="director-auth-screen"><section className="director-auth-card"><a className="director-brand" href="#acceso"><img src={logoColegio} alt="Félix, Educación Bilingüe y Católica"/><span>PAPELERÍA - COLEGIO FÉLIX DE JESÚS ROUGIER</span></a><span className="director-eyebrow">PANEL DE DIRECCIÓN</span><h1>Bienvenido</h1><p className="director-auth-description">Inicia sesión para revisar y gestionar las solicitudes de papelería.</p>{supabaseConfigError&&<p className="director-alert" role="alert">Configura VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en el .env.local principal.</p>}<form onSubmit={iniciar}><label>Correo electrónico<input className="control" type="email" autoComplete="username" required value={correo} onChange={e=>setCorreo(e.target.value)}/></label><label>Contraseña<span className="password-field"><input id="director-login-password" className="control" type={mostrarContrasena?'text':'password'} autoComplete="current-password" required value={contrasena} onChange={e=>setContrasena(e.target.value)}/><button className="password-toggle" type="button" aria-controls="director-login-password" aria-pressed={mostrarContrasena} onClick={()=>setMostrarContrasena(actual=>!actual)}>{mostrarContrasena?'Ocultar':'Mostrar'}</button></span></label><button className="director-approve director-login-button" disabled={iniciando||!supabase}>{iniciando?'Iniciando sesión…':'Iniciar sesión'}</button>{error&&<p className="director-login-error" role="alert">{error}</p>}</form><small className="director-auth-footnote">Acceso exclusivo para personal autorizado.</small></section></main>
  return <DirectorTemplate pedidos={pedidos} aprobar={p=>cambiar(p,'Aprobado')} rechazar={p=>cambiar(p,'Rechazado')} error={error} nombre={perfil.nombre||usuario.email||'Dirección'} seccion={perfil.role === 'director' ? perfil.seccion_director : null} cerrarSesion={()=>void supabase?.auth.signOut()}/>
}
