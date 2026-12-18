import { useEffect, useRef, useMemo, useState, type FormEvent } from 'react'
import type { Rol, SeccionDirector, Usuario } from '../types'

export type RolAdministrable = Extract<Rol, 'requester' | 'director' | 'cashier' | 'admin'>
type RolGestionable = RolAdministrable | 'user_manager'
export type NuevaCuenta = { nombre: string; correo: string; contrasena: string; rol: RolGestionable; seccionDirector?: SeccionDirector | null }
export type EdicionCuenta = { nombre: string; correo: string; rol: RolGestionable; seccionDirector?: SeccionDirector | null }

const formularioInicial: NuevaCuenta = { nombre: '', correo: '', contrasena: '', rol: 'cashier', seccionDirector: null }
const seccionesDirector: SeccionDirector[] = ['Kínder', 'Primaria', 'Secundaria', 'Preparatoria']
const roles: { value: RolGestionable; label: string }[] = [
  { value: 'requester', label: 'Solicitante' },
  { value: 'director', label: 'Director' },
  { value: 'cashier', label: 'Cajero' },
  { value: 'user_manager', label: 'Administración de usuarios' },
  { value: 'admin', label: 'Administrador' },
]
const rolesAlta = roles.filter(role => role.value !== 'requester')

function nombreRol(rol: Rol) {
  return roles.find(item => item.value === rol)?.label ?? 'Cuenta protegida'
}

export function GestionUsuarios({
  usuarios,
  usuarioActualId,
  crear,
  cambiarEstado,
  cambiarMiContrasena,
  cambiarContrasena,
  editar,
  eliminar,
  recargar,
}: {
  usuarios: Usuario[]
  usuarioActualId: string
  crear: (cuenta: NuevaCuenta) => Promise<string | null>
  cambiarEstado: (id: string, activo: boolean) => Promise<string | null>
  cambiarMiContrasena: (actual: string, password: string) => Promise<string | null>
  cambiarContrasena: CambiarContrasena
  editar: (id: string, cuenta: EdicionCuenta) => Promise<string | null>
  eliminar: (id: string) => Promise<string | null>
  recargar: () => void
}) {
  const [cuentaClave, setCuentaClave] = useState<Usuario | null>(null)
  const esAdmin = usuarios.some(usuario => usuario.id === usuarioActualId && usuario.rol === 'admin')
  const [formulario, setFormulario] = useState<NuevaCuenta>(formularioInicial)
  const [mostrarContrasena, setMostrarContrasena] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [filtroRol, setFiltroRol] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [cambiandoEstado, setCambiandoEstado] = useState<string | null>(null)
  const [cuentaEditando, setCuentaEditando] = useState<Usuario | null>(null)
  const [formularioEdicion, setFormularioEdicion] = useState<EdicionCuenta>({ nombre: '', correo: '', rol: 'requester', seccionDirector: null })
  const [guardandoEdicion, setGuardandoEdicion] = useState(false)
  const [errorEdicion, setErrorEdicion] = useState('')
  const [eliminando, setEliminando] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const cuentas = useMemo(() => usuarios.filter(usuario => roles.some(role => role.value === usuario.rol)), [usuarios])
  const cuentasFiltradas = useMemo(() => {
    const consulta = busqueda.trim().toLocaleLowerCase('es-MX')
    return cuentas.filter(usuario => {
      const coincideBusqueda = !consulta || `${usuario.nombre} ${usuario.correo} ${nombreRol(usuario.rol)} ${usuario.seccionDirector || ''} ${usuario.estatus}`.toLocaleLowerCase('es-MX').includes(consulta)
      return coincideBusqueda && (!filtroRol || usuario.rol === filtroRol) && (!filtroEstado || usuario.estatus === filtroEstado)
    })
  }, [busqueda, cuentas, filtroRol, filtroEstado])

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    setError('')
    setMensaje('')
    setGuardando(true)
    const resultado = await crear({ ...formulario, nombre: formulario.nombre.trim(), correo: formulario.correo.trim().toLowerCase(), seccionDirector: formulario.rol === 'director' ? formulario.seccionDirector : null })
    setGuardando(false)
    if (resultado) { setError(resultado); return }
    setFormulario(formularioInicial)
    setMensaje('La cuenta se creó. Entrega a la persona su correo y contraseña inicial de forma segura.')
  }

  const alternarEstado = async (usuario: Usuario) => {
    const activar = usuario.estatus !== 'Activo'
    if (!activar && !window.confirm(`¿Dar de baja la cuenta de ${usuario.nombre}? Ya no podrá iniciar sesión ni operar en el sistema.`)) return
    setCambiandoEstado(usuario.id)
    setError('')
    setMensaje('')
    const resultado = await cambiarEstado(usuario.id, activar)
    setCambiandoEstado(null)
    if (resultado) setError(resultado)
    else setMensaje(`Cuenta ${activar ? 'reactivada' : 'dada de baja'} correctamente.`)
  }

  const iniciarEdicion = (usuario: Usuario) => {
    setCuentaEditando(usuario)
    setFormularioEdicion({ nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol as RolGestionable, seccionDirector: usuario.seccionDirector || null })
    setErrorEdicion('')
    setError('')
    setMensaje('')
  }

  const guardarEdicion = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    if (!cuentaEditando) return
    setErrorEdicion('')
    setMensaje('')
    setGuardandoEdicion(true)
    const resultado = await editar(cuentaEditando.id, {
      nombre: formularioEdicion.nombre.trim(),
      correo: formularioEdicion.correo.trim().toLowerCase(),
      rol: formularioEdicion.rol,
      seccionDirector: formularioEdicion.rol === 'director' ? formularioEdicion.seccionDirector : null,
    })
    setGuardandoEdicion(false)
    if (resultado) { setErrorEdicion(resultado); return }
    setCuentaEditando(null)
    setMensaje(`Se actualizaron los datos de ${formularioEdicion.nombre.trim()}.`)
  }

  const eliminarCuenta = async (usuario: Usuario) => {
    if (!window.confirm(`¿Eliminar permanentemente la cuenta de ${usuario.nombre} (${usuario.correo})? Ya no podrá iniciar sesión. Si tiene ventas u otros registros vinculados, la eliminación se rechazará para proteger el historial.`)) return
    setEliminando(usuario.id)
    setError('')
    setMensaje('')
    const resultado = await eliminar(usuario.id)
    setEliminando(null)
    if (resultado) setError(resultado)
    else setMensaje(`La cuenta de ${usuario.nombre} se eliminó.`)
  }

  return <>
    <header className="page-header">
      <div><h1>Administración de usuarios</h1><p>Crea cuentas, actualiza sus datos y administra su acceso.</p></div>
    </header>

    {error && <p className="user-manager-message error" role="alert">{error}</p>}
    {mensaje && <p className="user-manager-message success" role="status">{mensaje}</p>}

    <div className="user-manager-layout">
      <section className="user-manager-create panel" aria-labelledby="new-user-title">
        <span className="user-manager-create-icon" aria-hidden="true">♙+</span>
        <div className="user-manager-section-title"><div><h2 id="new-user-title">Dar de alta una cuenta</h2><p>La contraseña inicial debe tener al menos 8 caracteres.</p></div></div>
        <form onSubmit={enviar}>
          <label>Nombre completo<input value={formulario.nombre} onChange={e => setFormulario(v => ({ ...v, nombre: e.target.value }))} minLength={2} maxLength={120} autoComplete="name" required /></label>
          <label>Correo electrónico<input type="email" value={formulario.correo} onChange={e => setFormulario(v => ({ ...v, correo: e.target.value }))} maxLength={254} autoComplete="email" required /></label>
          <label>Rol de la cuenta<select value={formulario.rol} onChange={e => setFormulario(v => ({ ...v, rol: e.target.value as RolGestionable }))}>{rolesAlta.map(role => <option key={role.value} value={role.value}>{role.label}</option>)}</select></label>
          {formulario.rol === 'director' && <label>Sección que atenderá<select required value={formulario.seccionDirector || ''} onChange={e => setFormulario(v => ({ ...v, seccionDirector: (e.target.value || null) as SeccionDirector | null }))}><option value="">Selecciona una sección</option>{seccionesDirector.map(seccion => <option key={seccion} value={seccion}>{seccion}</option>)}</select></label>}
          <label>Contraseña inicial<span className="user-manager-password"><input type={mostrarContrasena ? 'text' : 'password'} value={formulario.contrasena} onChange={e => setFormulario(v => ({ ...v, contrasena: e.target.value }))} minLength={8} maxLength={128} autoComplete="new-password" required /><button type="button" aria-label={mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={mostrarContrasena} onClick={() => setMostrarContrasena(actual => !actual)}>{mostrarContrasena ? 'Ocultar' : 'Mostrar'}</button></span></label>
          <small className="user-manager-password-hint">Mínimo 8 caracteres.</small>
          <button className="primary" type="submit" disabled={guardando}>{guardando ? 'Creando cuenta…' : 'Crear cuenta'}</button>
        </form>
      </section>

      <section className="user-manager-list panel" aria-labelledby="user-list-title">
        <div className="user-manager-section-title"><div><h2 id="user-list-title">Directorio de usuarios</h2><p>{cuentas.length} {cuentas.length === 1 ? 'cuenta' : 'cuentas'} registradas</p></div></div>
        <div className="user-manager-directory-toolbar">
          <label className="user-manager-search"><span aria-hidden="true">⌕</span><input type="search" aria-label="Buscar cuentas" placeholder="Buscar por nombre o correo…" value={busqueda} onChange={evento => setBusqueda(evento.target.value)} /></label>
          <select aria-label="Filtrar por rol" value={filtroRol} onChange={evento => setFiltroRol(evento.target.value)}><option value="">Todos los roles</option>{rolesAlta.map(role => <option key={role.value} value={role.value}>{role.label}</option>)}</select>
          <select aria-label="Filtrar por estado" value={filtroEstado} onChange={evento => setFiltroEstado(evento.target.value)}><option value="">Todos los estados</option><option value="Activo">Activo</option><option value="Inactivo">Inactivo</option></select>
          <button className="user-manager-refresh-icon" type="button" aria-label="Actualizar lista" title="Actualizar lista" onClick={recargar}>↻</button>
        </div>
        {!cuentasFiltradas.length ? <div className="directory-empty">{cuentas.length ? 'No se encontraron cuentas con esa búsqueda.' : 'Todavía no hay cuentas de personal para mostrar.'}</div> : <div className="user-manager-account-list">
          <div className="user-manager-account-head"><span>Usuario</span><span>Rol</span><span>Sección</span><span>Estado</span><span>Acciones</span></div>
          {cuentasFiltradas.map(usuario => <article className="user-manager-account" key={usuario.id}>
            <div className="user-manager-identity"><span className="user-manager-avatar" aria-hidden="true">{usuario.nombre.trim().split(/\s+/).slice(0, 2).map(parte => parte[0]).join('').toLocaleUpperCase('es-MX')}</span><span><b>{usuario.nombre}</b><small>{usuario.correo}</small></span></div>
            <div className="user-manager-account-role">{nombreRol(usuario.rol)}</div>
            <div className="user-manager-account-section">{usuario.seccionDirector || '—'}</div>
            <span className={`user-status ${usuario.estatus === 'Activo' ? 'user-active' : 'user-inactive'}`}>{usuario.estatus}</span>
            <div className="user-manager-actions">{usuario.id === usuarioActualId ? <button type="button" className="user-manager-edit"
              disabled={cambiandoEstado !== null || eliminando !== null || guardandoEdicion}
              onClick={() => {
                setMensaje('')
                setError('')
                setCuentaClave(usuario)
              }}>Cambiar mi contraseña</button> : <><button className="user-manager-edit" disabled={cambiandoEstado !== null || eliminando !== null || guardandoEdicion} onClick={() => iniciarEdicion(usuario)}>Editar</button><details className="user-manager-more"><summary aria-label={`Más acciones para ${usuario.nombre}`} title="Más acciones">⋮</summary><div className="user-manager-more-menu">
              {(esAdmin || ['requester', 'director', 'cashier', 'admin'].includes(usuario.rol)) &&
                <button className="user-manager-change-password" disabled={cambiandoEstado !== null || eliminando !== null || guardandoEdicion}
                  onClick={evento => {
                    evento.currentTarget.closest('details')?.removeAttribute('open')
                    setMensaje('')
                    setError('')
                    setCuentaClave(usuario)
                  }}>Cambiar contraseña</button>}
              <button className={usuario.estatus === 'Activo' ? 'user-manager-disable' : 'user-manager-enable'} disabled={cambiandoEstado !== null || eliminando !== null || guardandoEdicion} onClick={() => void alternarEstado(usuario)}>{cambiandoEstado === usuario.id ? 'Guardando…' : usuario.estatus === 'Activo' ? 'Desactivar cuenta' : 'Activar cuenta'}</button><button className="user-manager-delete" disabled={cambiandoEstado !== null || eliminando !== null || guardandoEdicion} onClick={() => void eliminarCuenta(usuario)}>{eliminando === usuario.id ? 'Eliminando…' : 'Eliminar usuario'}</button></div></details></>}</div>
          </article>)}
        </div>}
        <small className="user-manager-result-count">Mostrando {cuentasFiltradas.length} de {cuentas.length} usuarios</small>
      </section>
    </div>

    {cuentaClave && <DialogoContrasena cuenta={cuentaClave} propia={cuentaClave.id === usuarioActualId}
      cambiar={(actual, nueva) => cuentaClave.id === usuarioActualId
        ? cambiarMiContrasena(actual, nueva)
        : cambiarContrasena(cuentaClave.id, nueva)}
      cerrar={() => setCuentaClave(null)} alGuardar={() => {
        setMensaje(cuentaClave.id === usuarioActualId ? 'Se cambió tu contraseña.' : `Se cambió la contraseña de ${cuentaClave.nombre}.`)
        setCuentaClave(null)
      }} />}

    {cuentaEditando && <div className="user-manager-modal-backdrop" onMouseDown={evento => { if (evento.target === evento.currentTarget && !guardandoEdicion) { setCuentaEditando(null); setErrorEdicion('') } }}>
      <section className="user-manager-modal" role="dialog" aria-modal="true" aria-labelledby="edit-user-title">
        <div className="user-manager-modal-heading"><div><span>EDITAR CUENTA</span><h2 id="edit-user-title">Datos del personal</h2></div><button type="button" aria-label="Cerrar" disabled={guardandoEdicion} onClick={() => { setCuentaEditando(null); setErrorEdicion('') }}>×</button></div>
        <form onSubmit={guardarEdicion}>
          <label>Nombre completo<input value={formularioEdicion.nombre} onChange={evento => setFormularioEdicion(actual => ({ ...actual, nombre: evento.target.value }))} minLength={2} maxLength={120} autoComplete="name" required /></label>
          <label>Correo electrónico<input type="email" value={formularioEdicion.correo} onChange={evento => setFormularioEdicion(actual => ({ ...actual, correo: evento.target.value }))} maxLength={254} autoComplete="email" required /></label>
          <label>Rol de la cuenta<select value={formularioEdicion.rol} onChange={evento => setFormularioEdicion(actual => ({ ...actual, rol: evento.target.value as RolGestionable }))}>{roles.map(role => <option key={role.value} value={role.value}>{role.label}</option>)}</select></label>
          {formularioEdicion.rol === 'director' && <label>Sección que atenderá<select required value={formularioEdicion.seccionDirector || ''} onChange={evento => setFormularioEdicion(actual => ({ ...actual, seccionDirector: (evento.target.value || null) as SeccionDirector | null }))}><option value="">Selecciona una sección</option>{seccionesDirector.map(seccion => <option key={seccion} value={seccion}>{seccion}</option>)}</select></label>}
          {errorEdicion && <p className="user-manager-message error" role="alert">{errorEdicion}</p>}
          <div className="user-manager-modal-actions"><button className="user-manager-cancel" type="button" disabled={guardandoEdicion} onClick={() => { setCuentaEditando(null); setErrorEdicion('') }}>Cancelar</button><button className="user-manager-save" type="submit" disabled={guardandoEdicion}>{guardandoEdicion ? 'Guardando…' : 'Guardar cambios'}</button></div>
        </form>
      </section>
    </div>}
  </>
}

type CambiarContrasena = (id: string, password: string) => Promise<string | null>

function generarContrasena() {
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*?'
  const bytes = new Uint8Array(20)
  let clave: string
  do {
    crypto.getRandomValues(bytes)
    clave = Array.from(bytes, valor => alfabeto[valor % alfabeto.length]).join('')
  } while (!/[A-Z]/.test(clave) || !/[a-z]/.test(clave) || !/\d/.test(clave) || !/\W/.test(clave))
  return clave
}

function DialogoContrasena({ cuenta, propia, cambiar, cerrar, alGuardar }: {
  cuenta: Usuario
  propia: boolean
  cambiar: (actual: string, nueva: string) => Promise<string | null>
  cerrar: () => void
  alGuardar: () => void
}) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [actual, setActual] = useState('')
  const [clave, setClave] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [visible, setVisible] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const modal = dialogo.current!
    modal.showModal()
    return () => modal.close()
  }, [])

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    if (guardando) return
    if (!clave.trim() || clave.length < 8) return setError('Escribe una contraseña de al menos 8 caracteres.')
    if (propia && actual === clave) return setError('Elige una contraseña diferente a la actual.')
    if (clave !== confirmacion) return setError('Las contraseñas no coinciden.')
    setGuardando(true)
    setError('')
    try {
      const fallo = await cambiar(actual, clave)
      if (fallo) setError(fallo)
      else alGuardar()
    } catch {
      setError('No se pudo confirmar el cambio. Revisa la conexión.')
    } finally {
      setGuardando(false)
    }
  }

  return <dialog ref={dialogo} className="user-manager-modal" aria-labelledby="password-title"
    onCancel={evento => { evento.preventDefault(); if (!guardando) cerrar() }}>
    <div className="user-manager-modal-heading">
      <div><span>SEGURIDAD</span><h2 id="password-title">{propia ? 'Cambiar mi contraseña' : 'Cambiar contraseña'}</h2></div>
      <button type="button" aria-label="Cerrar" disabled={guardando} onClick={cerrar}>×</button>
    </div>
    <form onSubmit={guardar}>
      <div><strong>{cuenta.nombre}</strong><br />{cuenta.correo}</div>
      {propia && <label>Contraseña actual
        <input required autoFocus autoComplete="current-password" type="password" disabled={guardando}
          value={actual} onChange={e => setActual(e.target.value)} />
      </label>}
      <label>Nueva contraseña
        <span className="user-manager-password">
          <input required autoFocus={!propia} autoComplete="new-password" minLength={8} maxLength={128} disabled={guardando}
            type={visible ? 'text' : 'password'} value={clave} onChange={e => setClave(e.target.value)} />
          <button type="button" aria-label="Mostrar nueva contraseña y confirmación" aria-pressed={visible}
            onClick={() => setVisible(!visible)}>{visible ? 'Ocultar' : 'Mostrar'}</button>
        </span>
      </label>
      <small className="user-manager-password-hint">De 8 a 128 caracteres.</small>
      <label>Confirmar contraseña
        <input required autoComplete="new-password" minLength={8} maxLength={128} disabled={guardando}
          type={visible ? 'text' : 'password'} value={confirmacion} onChange={e => setConfirmacion(e.target.value)} />
      </label>
      <button className="user-manager-cancel" type="button" disabled={guardando} onClick={() => {
        const nueva = generarContrasena()
        setClave(nueva)
        setConfirmacion(nueva)
        setVisible(true)
        setError('')
      }}>Generar contraseña aleatoria</button>
      <small>Guarda la nueva contraseña antes de confirmar. Después no podrás consultarla.</small>
      {error && <p className="user-manager-message error" role="alert">{error}</p>}
      <div className="user-manager-modal-actions">
        <button className="user-manager-cancel" type="button" disabled={guardando} onClick={cerrar}>Cancelar</button>
        <button className="user-manager-save" type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar contraseña'}</button>
      </div>
    </form>
  </dialog>
}
