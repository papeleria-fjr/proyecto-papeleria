import { useState, type FormEvent } from 'react'
import logoColegio from '../assets/logo-colegio.png'

export function Login({ entrar, error, cargando }: { entrar: (email:string,password:string)=>Promise<void>; error:string; cargando:boolean }) {
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [mostrarPassword,setMostrarPassword]=useState(false)
  const [enviando,setEnviando]=useState(false)
  const submit=async(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();setEnviando(true);await entrar(email.trim(),password);setEnviando(false)}
  return <main className="auth-screen"><form className="auth-card" onSubmit={submit}>
    <div className="auth-brand"><img src={logoColegio} alt="Félix, Educación Bilingüe y Católica"/><span>PAPELERÍA - COLEGIO FÉLIX DE JESÚS ROUGIER</span></div>
    <span className="auth-kicker">PANEL DE ADMINISTRACIÓN</span><h1 className="auth-title">Bienvenido</h1>
    <p className="auth-description">Inicia sesión para administrar usuarios, inventario y solicitudes de papelería.</p>
    {cargando?<p role="status">Verificando sesión…</p>:<>
      <label className="auth-field">Correo electrónico<input className="auth-input" type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@colegio.edu.mx" required/></label>
      <label className="auth-field">Contraseña<span className="password-field"><input id="admin-login-password" className="auth-input" type={mostrarPassword?'text':'password'} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/><button className="password-toggle" type="button" aria-controls="admin-login-password" aria-pressed={mostrarPassword} onClick={()=>setMostrarPassword(actual=>!actual)}>{mostrarPassword?'Ocultar':'Mostrar'}</button></span></label>
      {error&&<p className="auth-error" role="alert">{error}</p>}
      <button className="auth-submit" type="submit" disabled={enviando}>{enviando?'Iniciando sesión…':'Iniciar sesión'}</button>
    </>}
    <small className="auth-footer">Acceso exclusivo para personal autorizado.</small>
  </form></main>
}
