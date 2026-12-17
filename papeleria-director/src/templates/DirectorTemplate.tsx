import { useMemo, useState } from 'react'
import { StatusBadge } from '../components/StatusBadge'
import type { Pedido } from '../types'
import type { SeccionDirector } from '../types'
import logoColegio from '../assets/fjr-sinfondo.png'

type Filtro = 'Todas' | 'Pendiente' | 'Aprobado' | 'Rechazado'

interface Props {
  pedidos: Pedido[]
  aprobar: (p: Pedido) => void
  rechazar: (p: Pedido) => void
  error: string
  nombre: string
  seccion: SeccionDirector | null
  cerrarSesion: () => void
}

const filtros: Filtro[] = ['Todas', 'Pendiente', 'Aprobado', 'Rechazado']
const normalizar = (texto: string) => texto.toLocaleLowerCase('es-MX').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const esAprobada = (estado: Pedido['estado']) => ['Aprobado', 'Preparando', 'Listo'].includes(estado)

export function DirectorTemplate({ pedidos, aprobar, rechazar, error, nombre, seccion, cerrarSesion }: Props) {
  const [filtro, setFiltro] = useState<Filtro>('Todas')
  const [busqueda, setBusqueda] = useState('')
  const [solicitudSeleccionada, setSolicitudSeleccionada] = useState('')
  const pedidosVisibles = useMemo(() => seccion
    ? pedidos.filter(p => normalizar(p.solicitante.seccion) === normalizar(seccion))
    : pedidos, [pedidos, seccion])
  const lista = useMemo(() => pedidosVisibles.filter(p => {
    const coincideEstado = filtro === 'Todas' || (filtro === 'Aprobado' ? esAprobada(p.estado) : p.estado === filtro)
    const texto = normalizar(`${p.folio} ${p.solicitante.nombre} ${p.solicitante.correo} ${p.solicitante.seccion} ${p.materiales.map(m => m.producto).join(' ')}`)
    return coincideEstado && texto.includes(normalizar(busqueda.trim()))
  }), [pedidosVisibles, filtro, busqueda])
  const seleccionada = lista.find(p => p.id === solicitudSeleccionada) || lista[0] || null
  const pendientes = pedidosVisibles.filter(p => p.estado === 'Pendiente').length
  const aprobadas = pedidosVisibles.filter(p => esAprobada(p.estado)).length
  const entregadas = pedidosVisibles.filter(p => p.estado === 'Entregado').length

  return <div className="director-app">
    <header className="director-topbar">
      <a className="director-brand" href="#inicio" aria-label="Papelería del Colegio Félix de Jesús Rougier, inicio"><img src={logoColegio} alt="Félix, Educación Bilingüe y Católica"/><span>PAPELERÍA - COLEGIO FÉLIX DE JESÚS ROUGIER</span></a>
      <div className="director-account"><span className="director-account-avatar" aria-hidden="true">{(nombre || 'D').trim().charAt(0).toLocaleUpperCase('es-MX')}</span><span className="director-account-name"><b>{nombre || 'Dirección'}</b><small>Director</small></span><button className="director-logout" onClick={cerrarSesion}>Cerrar sesión</button></div>
    </header>

    <main className="director-main" id="inicio">
      <section className="director-welcome"><div><span className="director-eyebrow">PANEL DE DIRECCIÓN{seccion ? ` · ${seccion.toLocaleUpperCase('es-MX')}` : ''}</span><h1>Control de solicitudes</h1><p>{seccion ? `Revisa y autoriza las solicitudes de ${seccion}.` : 'Revisa cada solicitud y decide si se autoriza para que caja prepare el pedido.'}</p></div></section>

      {error && <div className="director-alert" role="alert"><span aria-hidden="true">!</span>{error}</div>}

      <section className="director-metrics" aria-label="Resumen de solicitudes">
        <article><span>Solicitudes</span><b>{pedidosVisibles.length}</b></article>
        <article className="metric-pending"><span>Pendientes</span><b>{pendientes}</b></article>
        <article className="metric-approved"><span>Aprobadas</span><b>{aprobadas}</b></article>
        <article className="metric-delivered"><span>Entregadas</span><b>{entregadas}</b></article>
      </section>

      <section className="director-review-layout" aria-label="Control de solicitudes">
        <aside className="director-inbox">
          <div className="director-inbox-heading"><h2 id="requests-title">Bandeja de solicitudes</h2><span>{lista.length} {lista.length === 1 ? 'solicitud' : 'solicitudes'}</span></div>
          <label className="director-search"><span aria-hidden="true">⌕</span><input aria-label="Buscar solicitud" placeholder="Buscar solicitud..." value={busqueda} onChange={e => setBusqueda(e.target.value)} /></label>
          <div className="director-toolbar" role="group" aria-label="Filtrar solicitudes">
            {filtros.map(item => <button type="button" key={item} className={`director-filter ${filtro === item ? 'selected' : ''}`} aria-pressed={filtro === item} onClick={() => setFiltro(item)}>{item === 'Aprobado' ? 'Aprobadas' : item === 'Rechazado' ? 'Rechazadas' : item === 'Pendiente' ? 'Pendientes' : item}<span>{item === 'Todas' ? pedidosVisibles.length : item === 'Aprobado' ? aprobadas : pedidosVisibles.filter(p => p.estado === item).length}</span></button>)}
          </div>
          {lista.length === 0 ? <div className="director-empty director-inbox-empty"><span className="director-empty-icon" aria-hidden="true">▤</span><h3>{pedidosVisibles.length === 0 ? 'Aún no hay solicitudes' : 'No encontramos solicitudes'}</h3><p>{pedidosVisibles.length === 0 ? `Cuando alguien envíe una solicitud de ${seccion || 'papelería'}, aparecerá aquí para que puedas revisarla.` : 'Prueba con otro filtro o cambia el texto de búsqueda.'}</p></div> : <div className="director-inbox-list">
            {lista.map(p => <button type="button" key={p.id} className={`director-inbox-item ${seleccionada?.id === p.id ? 'selected' : ''}`} aria-pressed={seleccionada?.id === p.id} onClick={() => setSolicitudSeleccionada(p.id)}>
              <span className="director-person-avatar" aria-hidden="true">{(p.solicitante.nombre || '?').trim().charAt(0).toLocaleUpperCase('es-MX')}</span><span className="director-inbox-copy"><b>{p.solicitante.nombre || 'Solicitante'}</b><small>Solicitud de papelería</small></span><StatusBadge estado={p.estado}/>
            </button>)}
          </div>}
        </aside>
        {seleccionada ? <article className="director-detail">
          <div className="director-detail-heading"><div><h2>Detalle de solicitud</h2><p>{seleccionada.folio}</p></div><StatusBadge estado={seleccionada.estado}/></div>
          <dl className="director-detail-facts"><div><dt>Solicitante</dt><dd>{seleccionada.solicitante.nombre || 'Solicitante'}</dd></div><div><dt>Sección</dt><dd>{seleccionada.solicitante.seccion}</dd></div><div className="fact-wide"><dt>Fecha de solicitud</dt><dd>{seleccionada.fecha}</dd></div></dl>
          <h3>Material solicitado</h3><ul className="director-material-list"><li className="director-material-head"><span>Material solicitado</span><b>Cantidad</b></li>{seleccionada.materiales.map((m, i) => <li key={`${m.producto}-${i}`}><span>{m.producto}</span><b>{m.cantidad} {m.cantidad === 1 ? 'pza.' : 'pzas.'}</b></li>)}</ul>
          {seleccionada.estado === 'Pendiente' ? <div className="director-review-actions"><button type="button" className="director-reject" onClick={() => rechazar(seleccionada)}>Rechazar</button><button type="button" className="director-approve" onClick={() => aprobar(seleccionada)}>Autorizar</button></div> : <p className="director-completed-note">{seleccionada.estado === 'Aprobado' ? 'La solicitud fue autorizada y enviada a caja.' : seleccionada.estado === 'Entregado' ? 'El pedido ya fue entregado.' : seleccionada.estado === 'Rechazado' ? 'Esta solicitud fue rechazada.' : `Estado actual: ${seleccionada.estado}.`}</p>}
        </article> : <article className="director-detail director-empty-detail"><h2>{busqueda ? 'Sin resultados' : 'Selecciona una solicitud'}</h2><p>{busqueda ? 'Cambia la búsqueda o el filtro para ver solicitudes.' : 'Elige una solicitud de la bandeja para consultar su detalle.'}</p></article>}
      </section>
      <footer className="director-footer">Sistema de Papelería <span>Panel de Dirección</span></footer>
    </main>
  </div>
}
