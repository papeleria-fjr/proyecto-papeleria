import { useState } from 'react'
import type { Proveedor, Rol, SeccionDirector, Usuario } from '../types'

interface UsuariosProps {
  usuarios: Usuario[]
  usuarioActualId: string
  crear: (cuenta: { nombre: string; correo: string; contrasena: string; rol: Rol; seccionDirector?: SeccionDirector | null }) => Promise<string | null>
  editar: (usuario: Usuario) => Promise<string | null>
  cambiarEstado: (id: string, activo: boolean) => Promise<string | null>
  eliminar: (id: string) => Promise<string | null>
  recargar: () => void
}

const usuarioVacio: Omit<Usuario, 'id'|'correo'> = {
  nombre: '',
  rol: 'cashier',
  estatus: 'Activo',
}
const cuentaNuevaVacia = { nombre: '', correo: '', contrasena: '', rol: 'cashier' as Rol, seccionDirector: '' }
const seccionesDirector: SeccionDirector[] = ['Kínder', 'Primaria', 'Secundaria', 'Preparatoria']

export function Usuarios({
  usuarios,
  usuarioActualId,
  crear,
  editar,
  cambiarEstado,
  eliminar,
  recargar,
}: UsuariosProps) {
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [usuarioEditando, setUsuarioEditando] =
    useState<Usuario | null>(null)

  const [formulario, setFormulario] =
    useState<Omit<Usuario, 'id'|'correo'>>(usuarioVacio)
  const [correoNuevo, setCorreoNuevo] = useState('')
  const [guardandoEdicion, setGuardandoEdicion] = useState(false)
  const [errorEdicion, setErrorEdicion] = useState('')
  const [mensajeUsuarios, setMensajeUsuarios] = useState('')
  const [errorAccion, setErrorAccion] = useState('')
  const [cambiandoEstado, setCambiandoEstado] = useState<string | null>(null)
  const [errorEliminacion, setErrorEliminacion] = useState('')
  const [eliminando, setEliminando] = useState<string | null>(null)
  const [mostrarAlta, setMostrarAlta] = useState(false)
  const [cuentaNueva, setCuentaNueva] = useState(cuentaNuevaVacia)
  const [creando, setCreando] = useState(false)
  const [errorAlta, setErrorAlta] = useState('')
  const [mensajeAlta, setMensajeAlta] = useState('')

  const guardarAlta = async (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    setCreando(true); setErrorAlta(''); setMensajeAlta('')
    const error = await crear({ ...cuentaNueva, nombre: cuentaNueva.nombre.trim(), correo: cuentaNueva.correo.trim().toLowerCase(), seccionDirector: cuentaNueva.rol === 'director' ? cuentaNueva.seccionDirector as SeccionDirector : null })
    setCreando(false)
    if (error) { setErrorAlta(error); return }
    setMensajeAlta(`La cuenta de ${cuentaNueva.nombre.trim()} se creó con rol ${cuentaNueva.rol === 'admin' ? 'Administrador' : cuentaNueva.rol === 'user_manager' ? 'Administración de usuarios' : cuentaNueva.rol === 'director' ? `Director de ${cuentaNueva.seccionDirector}` : 'Cajero'}.`)
    setCuentaNueva(cuentaNuevaVacia)
    setMostrarAlta(false)
  }

  const abrirEditar = (usuario: Usuario) => {
    setUsuarioEditando(usuario)

    setFormulario({
      nombre: usuario.nombre,
      rol: usuario.rol,
      estatus: usuario.estatus,
      seccionDirector: usuario.seccionDirector || null,
    })
    setCorreoNuevo(usuario.correo)
    setErrorEdicion('')

    setMostrarFormulario(true)
  }

  const cerrarFormulario = () => {
    setMostrarFormulario(false)
    setUsuarioEditando(null)
    setFormulario(usuarioVacio)
    setCorreoNuevo('')
    setErrorEdicion('')
  }

  const guardar = async (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    if (!usuarioEditando) return
    const correo = correoNuevo.trim().toLocaleLowerCase('es-MX')
    if (correo !== usuarioEditando.correo.trim().toLocaleLowerCase('es-MX') && !window.confirm(`Se actualizará el correo de inicio de sesión de ${usuarioEditando.nombre} a ${correo}. Confirma que pertenece a esa persona.`)) return
    setGuardandoEdicion(true)
    setErrorEdicion('')
    const error = await editar({ ...usuarioEditando, ...formulario, correo, seccionDirector: formulario.rol === 'director' ? formulario.seccionDirector as SeccionDirector : null })
    setGuardandoEdicion(false)
    if (error) { setErrorEdicion(error); return }
    setMensajeUsuarios(`Se actualizaron los datos de ${formulario.nombre}.`)
    cerrarFormulario()
  }

  const alternarEstado = async (usuario: Usuario) => {
    const activo = usuario.estatus !== 'Activo'
    if (!activo && !window.confirm(`¿Dar de baja a ${usuario.nombre}? Ya no podrá iniciar sesión ni operar en el sistema.`)) return
    setCambiandoEstado(usuario.id)
    setErrorAccion('')
    const error = await cambiarEstado(usuario.id, activo)
    setCambiandoEstado(null)
    if (error) setErrorAccion(error)
    else setMensajeUsuarios(`La cuenta de ${usuario.nombre} quedó ${activo ? 'activa' : 'inactiva'}.`)
  }

  const confirmarEliminacion = async (usuario: Usuario) => {
    const confirmar = window.confirm(
      `¿Eliminar definitivamente la cuenta de ${usuario.nombre} (${usuario.correo})? Se borrará su acceso de Supabase y no se podrá recuperar. Si tiene ventas o movimientos de inventario asociados, la base de datos rechazará la eliminación para conservar el historial.`,
    )

    if (confirmar) {
      setEliminando(usuario.id)
      setErrorEliminacion('')
      const error = await eliminar(usuario.id)
      setEliminando(null)
      if (error) setErrorEliminacion(error)
      else setMensajeUsuarios(`La cuenta de ${usuario.nombre} se eliminó.`)
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Usuarios</h1>
          <p>Administración del personal con acceso al sistema.</p>
        </div>

        <div className="user-page-actions">
          <button className="gold" onClick={() => { setMostrarAlta(actual => !actual); setErrorAlta('') }}>{mostrarAlta ? 'Cancelar alta' : '+ Crear usuario'}</button>
          <button className="catalog-secondary" onClick={recargar}>Actualizar lista</button>
        </div>
      </header>

      {mensajeAlta && <p className="delivery-message exito" role="status">{mensajeAlta}</p>}
      {mensajeUsuarios && <p className="delivery-message exito" role="status">{mensajeUsuarios}</p>}
      {errorAccion && <p className="delivery-message error" role="alert">{errorAccion}</p>}
      {mostrarAlta && <form className="directory-form panel user-create-form" onSubmit={guardarAlta}>
        <h2>Crear cuenta de usuario</h2>
        <label>Nombre completo<input value={cuentaNueva.nombre} onChange={e => setCuentaNueva(actual => ({ ...actual, nombre: e.target.value }))} minLength={2} maxLength={120} autoComplete="name" required /></label>
        <label>Correo electrónico<input type="email" value={cuentaNueva.correo} onChange={e => setCuentaNueva(actual => ({ ...actual, correo: e.target.value }))} maxLength={254} autoComplete="off" placeholder="persona@colegio.edu.mx" required /></label>
        <label>Contraseña inicial<input type="password" value={cuentaNueva.contrasena} onChange={e => setCuentaNueva(actual => ({ ...actual, contrasena: e.target.value }))} minLength={8} maxLength={128} autoComplete="new-password" required /><small>Mínimo 8 caracteres.</small></label>
        <label>Rol<select value={cuentaNueva.rol} onChange={e => setCuentaNueva(actual => ({ ...actual, rol: e.target.value as Rol }))}>
          <option value="director">Director</option><option value="cashier">Cajero</option><option value="user_manager">Administración de usuarios</option><option value="admin">Administrador</option>
        </select></label>
        {cuentaNueva.rol === 'director' && <label>Sección que atenderá<select required value={cuentaNueva.seccionDirector} onChange={e => setCuentaNueva(actual => ({ ...actual, seccionDirector: e.target.value }))}><option value="">Selecciona una sección</option>{seccionesDirector.map(seccion => <option key={seccion} value={seccion}>{seccion}</option>)}</select></label>}
        {errorAlta && <p className="user-email-error" role="alert">{errorAlta}</p>}
        <div className="directory-form-actions"><button type="submit" className="primary" disabled={creando}>{creando ? 'Creando cuenta…' : 'Crear cuenta'}</button></div>
      </form>}

      {errorEliminacion && <p className="delivery-message error" role="alert">{errorEliminacion}</p>}

      {mostrarFormulario && (
        <form className="directory-form panel" onSubmit={guardar}>
          <label>
            Correo electrónico
            <input
              type="email"
              autoComplete="off"
              value={correoNuevo}
              onChange={(evento) => setCorreoNuevo(evento.target.value)}
              placeholder="persona@colegio.edu.mx"
              maxLength={254}
              required
            />
          </label>

          <label>
            Nombre
            <input
              value={formulario.nombre}
              onChange={(evento) =>
                setFormulario((actual) => ({
                  ...actual,
                  nombre: evento.target.value,
                }))
              }
              required
            />
          </label>

          <label>
            Rol
            <select
              value={formulario.rol}
              onChange={(evento) =>
                setFormulario((actual) => ({
                  ...actual,
                  rol: evento.target.value as Rol,
                }))
              }
            >
              {formulario.rol === 'requester' && <option value="requester" disabled>Solicitante (acceso por portal público)</option>}
              <option value="admin">Administrador</option>
              <option value="user_manager">Administración de usuarios</option>
              <option value="director">Director</option>
              <option value="cashier">Cajero</option>
            </select>
          </label>

          {formulario.rol === 'director' && <label>Sección que atenderá<select required value={formulario.seccionDirector || ''} onChange={evento => setFormulario(actual => ({ ...actual, seccionDirector: evento.target.value as SeccionDirector }))}><option value="">Selecciona una sección</option>{seccionesDirector.map(seccion => <option key={seccion} value={seccion}>{seccion}</option>)}</select></label>}

          {errorEdicion && <p className="user-email-error" role="alert">{errorEdicion}</p>}

          <div className="directory-form-actions user-edit-actions">
            <button
              type="button"
              className="reject"
              onClick={cerrarFormulario}
              disabled={guardandoEdicion}
            >
              Cancelar
            </button>

            <button type="submit" className="primary" disabled={guardandoEdicion}>
              {guardandoEdicion ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      )}

      <div className="table panel">
        <div className="tr users-table-row th">
          <span>Nombre</span>
          <span>Rol</span>
          <span>Estatus</span>
          <span>Acciones</span>
        </div>

        {usuarios.length === 0 ? (
          <div className="directory-empty">
            No existen usuarios registrados.
          </div>
        ) : (
          usuarios.map((usuario) => (
            <div className="tr users-table-row" key={usuario.id}>
              <div className="user-identity">
                <strong>{usuario.nombre}</strong>
                <small>{usuario.correo}</small>
              </div>

              <span>
                {usuario.rol === 'admin' ? 'Administrador' : usuario.rol === 'user_manager' ? 'Administración de usuarios' : usuario.rol === 'director' ? 'Director' : usuario.rol === 'cashier' ? 'Cajero' : 'Solicitante'}
                {usuario.rol === 'director' && <small className="user-role-section">{usuario.seccionDirector || 'Sin sección asignada'}</small>}
              </span>

              <span
                className={`user-status ${
                  usuario.estatus === 'Activo'
                    ? 'user-active'
                    : 'user-inactive'
                }`}
              >
                {usuario.estatus}
              </span>

              {usuario.id === usuarioActualId ? <span className="user-manager-protected">Tu cuenta</span> : <div className="directory-actions users-directory-actions">
                <button
                  className="edit-button"
                  disabled={eliminando !== null || cambiandoEstado !== null || guardandoEdicion}
                  onClick={() => abrirEditar(usuario)}
                >
                  Editar
                </button>
                <details className="users-directory-more">
                  <summary aria-label={`Más acciones para ${usuario.nombre}`} title="Más acciones">⋮</summary>
                  <div className="users-directory-more-menu">
                    <button
                      className={usuario.estatus === 'Activo' ? 'user-manager-disable' : 'user-manager-enable'}
                      disabled={eliminando !== null || cambiandoEstado !== null || guardandoEdicion}
                      onClick={evento => { evento.currentTarget.closest('details')?.removeAttribute('open'); void alternarEstado(usuario) }}
                    >
                      {cambiandoEstado === usuario.id ? 'Guardando…' : usuario.estatus === 'Activo' ? 'Desactivar cuenta' : 'Activar cuenta'}
                    </button>
                    <button
                      className="delete-button"
                      disabled={eliminando !== null || cambiandoEstado !== null || guardandoEdicion}
                      onClick={evento => { evento.currentTarget.closest('details')?.removeAttribute('open'); confirmarEliminacion(usuario) }}
                    >
                      {eliminando === usuario.id ? 'Eliminando…' : 'Eliminar usuario'}
                    </button>
                  </div>
                </details>
              </div>}
            </div>
          ))
        )}
      </div>
    </>
  )
}

interface ProveedoresProps {
  proveedores: Proveedor[]
  agregar: (proveedor: Proveedor) => void
  editar: (proveedor: Proveedor) => void
  eliminar: (id: number) => void
}

const proveedorVacio: Omit<Proveedor, 'id'> = {
  nombre: '',
  contacto: '',
}

export function Proveedores({
  proveedores,
  agregar,
  editar,
  eliminar,
}: ProveedoresProps) {
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [proveedorEditando, setProveedorEditando] =
    useState<Proveedor | null>(null)

  const [formulario, setFormulario] =
    useState<Omit<Proveedor, 'id'>>(proveedorVacio)

  const abrirNuevo = () => {
    setProveedorEditando(null)
    setFormulario(proveedorVacio)
    setMostrarFormulario(true)
  }

  const abrirEditar = (proveedor: Proveedor) => {
    setProveedorEditando(proveedor)

    setFormulario({
      nombre: proveedor.nombre,
      contacto: proveedor.contacto,
    })

    setMostrarFormulario(true)
  }

  const cerrarFormulario = () => {
    setMostrarFormulario(false)
    setProveedorEditando(null)
    setFormulario(proveedorVacio)
  }

  const guardar = (evento: React.FormEvent) => {
    evento.preventDefault()

    if (proveedorEditando) {
      editar({
        id: proveedorEditando.id,
        ...formulario,
      })
    } else {
      agregar({
        id: Date.now(),
        ...formulario,
      })
    }

    cerrarFormulario()
  }

  const confirmarEliminacion = (proveedor: Proveedor) => {
    const confirmar = window.confirm(
      `¿Deseas eliminar al proveedor "${proveedor.nombre}"?`,
    )

    if (confirmar) {
      eliminar(proveedor.id)
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Proveedores</h1>
          <p>Administración de contactos para abastecimiento.</p>
        </div>

        <button className="gold" onClick={abrirNuevo}>
          + Alta de proveedor
        </button>
      </header>

      {mostrarFormulario && (
        <form className="directory-form panel" onSubmit={guardar}>
          <label>
            Nombre del proveedor
            <input
              value={formulario.nombre}
              onChange={(evento) =>
                setFormulario((actual) => ({
                  ...actual,
                  nombre: evento.target.value,
                }))
              }
              required
            />
          </label>

          <label>
            Contacto
            <input
              value={formulario.contacto}
              onChange={(evento) =>
                setFormulario((actual) => ({
                  ...actual,
                  contacto: evento.target.value,
                }))
              }
              placeholder="Correo o teléfono"
              required
            />
          </label>

          <div className="directory-form-actions">
            <button
              type="button"
              className="reject"
              onClick={cerrarFormulario}
            >
              Cancelar
            </button>

            <button type="submit" className="primary">
              {proveedorEditando
                ? 'Guardar cambios'
                : 'Agregar proveedor'}
            </button>
          </div>
        </form>
      )}

      <div className="table panel">
        <div className="tr providers-table-row th">
          <span>Proveedor</span>
          <span>Contacto</span>
          <span>Acciones</span>
        </div>

        {proveedores.length === 0 ? (
          <div className="directory-empty">
            No existen proveedores registrados.
          </div>
        ) : (
          proveedores.map((proveedor) => (
            <div
              className="tr providers-table-row"
              key={proveedor.id}
            >
              <b>{proveedor.nombre}</b>
              <span>{proveedor.contacto}</span>

              <div className="directory-actions">
                <button
                  className="edit-button"
                  onClick={() => abrirEditar(proveedor)}
                >
                  Editar
                </button>

                <button
                  className="delete-button"
                  onClick={() =>
                    confirmarEliminacion(proveedor)
                  }
                >
                  Eliminar
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  )
}
