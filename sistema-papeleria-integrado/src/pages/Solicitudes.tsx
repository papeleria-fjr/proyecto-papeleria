import { useEffect, useMemo, useRef, useState } from 'react'
import type { Solicitud, SolicitudCoffeeBreak, SolicitudMantenimiento } from '../types'
import type { SeccionDirector } from '../types'

type DetalleSeleccionado =
  | { tipo: 'papeleria'; solicitud: Solicitud }
  | { tipo: 'coffee'; solicitud: SolicitudCoffeeBreak }
  | { tipo: 'mantenimiento'; solicitud: SolicitudMantenimiento }

type TarjetaBandeja = {
  key: string
  solicitante: string
  fecha: string
  estatus: string
  buscarTexto: string
  detalle: DetalleSeleccionado
}

function idDeSolicitud(detalle: DetalleSeleccionado): string {
  return detalle.tipo === 'papeleria' ? detalle.solicitud.id : detalle.solicitud.solicitudId
}

function normalizarTexto(texto: string): string {
  return texto.trim().toLocaleLowerCase('es-MX').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function mesDeFecha(fecha: string): string {
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(fecha)
  if (iso) {
    if (!fecha.includes('T')) return `${iso[1]}-${iso[2]}`
    const parts = new Intl.DateTimeFormat('en', { timeZone: 'America/Monterrey', year: 'numeric', month: '2-digit' }).formatToParts(new Date(fecha))
    return `${parts.find(part => part.type === 'year')?.value}-${parts.find(part => part.type === 'month')?.value}`
  }
  const local = /^\d{1,2}\/(\d{1,2})\/(\d{4})$/.exec(fecha)
  if (!local) return ''
  const first = Number(fecha.split('/')[0])
  const month = Number(local[1]) > 12 ? first : Number(local[1])
  return month >= 1 && month <= 12 ? `${local[3]}-${String(month).padStart(2, '0')}` : ''
}

function fechaLegible(fecha: string): string {
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(fecha)
  if (iso) {
    const date = fecha.includes('T') ? new Date(fecha) : new Date(`${fecha}T12:00:00`)
    return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeZone: fecha.includes('T') ? 'America/Monterrey' : undefined }).format(date)
  }
  return fecha
}

function mesActual(): string {
  const partes = new Intl.DateTimeFormat('es-MX', {
    timeZone: 'America/Monterrey', year: 'numeric', month: '2-digit',
  }).formatToParts(new Date())
  return `${partes.find(p => p.type === 'year')?.value}-${partes.find(p => p.type === 'month')?.value}`
}

export function Solicitudes({ solicitudes, solicitudesCoffeeBreak, solicitudesMantenimiento, seccionDirector = null, revisar, reenviarAviso }: { solicitudes: Solicitud[]; solicitudesCoffeeBreak: SolicitudCoffeeBreak[]; solicitudesMantenimiento: SolicitudMantenimiento[]; seccionDirector?: SeccionDirector | null; revisar: (id: string, estado: Solicitud['estatus']) => void; reenviarAviso: (id: string) => void }) {
  const [mes, setMes] = useState(mesActual)
  const [seccionActiva, setSeccionActiva] = useState<'papeleria' | 'coffee' | 'mantenimiento'>('papeleria')
  const [detalle, setDetalle] = useState<DetalleSeleccionado | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [filtroDirector, setFiltroDirector] = useState<'Todas' | 'Pendiente' | 'Aprobado' | 'Rechazado'>('Todas')
  const [tarjetaSeleccionada, setTarjetaSeleccionada] = useState('')
  const dialogo = useRef<HTMLDialogElement>(null)
  const solicitudesPapeleriaVisibles = useMemo(() => seccionDirector ? solicitudes.filter(s => normalizarTexto(s.seccion) === normalizarTexto(seccionDirector)) : solicitudes, [solicitudes, seccionDirector])
  const coffeeVisible = useMemo(() => seccionDirector ? solicitudesCoffeeBreak.filter(s => normalizarTexto(s.seccion) === normalizarTexto(seccionDirector)) : solicitudesCoffeeBreak, [solicitudesCoffeeBreak, seccionDirector])
  const mantenimientoVisible = useMemo(() => seccionDirector ? solicitudesMantenimiento.filter(s => normalizarTexto(s.seccion) === normalizarTexto(seccionDirector)) : solicitudesMantenimiento, [solicitudesMantenimiento, seccionDirector])
  const pedidos = useMemo(() => solicitudesPapeleriaVisibles.filter(s => mesDeFecha(s.fecha) === mes), [solicitudesPapeleriaVisibles, mes])
  const filas = pedidos.flatMap(s => s.materiales.map((material, indice) => ({
    ...material, solicitante: s.solicitante, clave: `${s.id}-${indice}`, solicitud: s,
  })))
  const total = filas.reduce((cantidad, material) => cantidad + material.cantidad, 0)
  const nombreMes = /^\d{4}-\d{2}$/.test(mes)
    ? new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' })
      .format(new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)) - 1, 1))
    : ''

  const bandejaDirector: TarjetaBandeja[] = useMemo(() => {
    if (seccionActiva === 'papeleria') return solicitudesPapeleriaVisibles.map(solicitud => ({
      key: solicitud.id, solicitante: solicitud.solicitante,
      fecha: fechaLegible(solicitud.fecha), estatus: solicitud.estatus,
      buscarTexto: `${solicitud.folio} ${solicitud.solicitante} ${solicitud.seccion} ${solicitud.materiales.map(material => material.producto).join(' ')}`,
      detalle: { tipo: 'papeleria', solicitud },
    }))
    if (seccionActiva === 'coffee') return coffeeVisible.map(solicitud => ({
      key: solicitud.id, solicitante: solicitud.solicitante,
      fecha: fechaLegible(solicitud.recibidoEn), estatus: solicitud.estatus,
      buscarTexto: `${solicitud.id} ${solicitud.solicitante} ${solicitud.seccion} ${solicitud.evento} ${solicitud.productosSolicitados || ''} ${solicitud.lugar}`,
      detalle: { tipo: 'coffee', solicitud },
    }))
    return mantenimientoVisible.map(solicitud => ({
      key: solicitud.id, solicitante: solicitud.solicitante,
      fecha: fechaLegible(solicitud.recibidoEn), estatus: solicitud.estatus,
      buscarTexto: `${solicitud.id} ${solicitud.solicitante} ${solicitud.seccion} ${solicitud.lugar} ${solicitud.descripcion}`,
      detalle: { tipo: 'mantenimiento', solicitud },
    }))
  }, [seccionActiva, solicitudesPapeleriaVisibles, coffeeVisible, mantenimientoVisible])
  const bandejaFiltrada = useMemo(() => {
    const texto = normalizarTexto(busqueda)
    return bandejaDirector.filter(item => {
      const coincideBusqueda = !texto || normalizarTexto(item.buscarTexto).includes(texto)
      const coincideEstado = filtroDirector === 'Todas'
        || (filtroDirector === 'Pendiente' && item.estatus === 'Pendiente')
        || (filtroDirector === 'Rechazado' && item.estatus === 'Rechazada')
        || (filtroDirector === 'Aprobado' && ['Autorizada', 'Preparando', 'Listo para entregar'].includes(item.estatus))
      return coincideBusqueda && coincideEstado
    })
  }, [bandejaDirector, busqueda, filtroDirector])
  const pendientesDirector = bandejaDirector.filter(item => item.estatus === 'Pendiente').length
  const aprobadasDirector = bandejaDirector.filter(item => ['Autorizada', 'Preparando', 'Listo para entregar'].includes(item.estatus)).length
  const rechazadasDirector = bandejaDirector.filter(item => item.estatus === 'Rechazada').length
  const entregadasDirector = bandejaDirector.filter(item => item.estatus === 'Entregado').length
  const seleccionadaDirector = bandejaFiltrada.find(item => `${item.detalle.tipo}-${item.key}` === tarjetaSeleccionada) || bandejaFiltrada[0] || null

  useEffect(() => {
    if (!seccionDirector && detalle && dialogo.current && !dialogo.current.open) dialogo.current.showModal()
  }, [detalle, seccionDirector])

  const cerrarDetalle = () => dialogo.current?.close()
  const resolverDetalle = (id: string, estado: 'Autorizada' | 'Rechazada') => {
    revisar(id, estado)
    if (!seccionDirector) cerrarDetalle()
  }

  if (seccionDirector) return <main className="director-review">
    <header className="page-header director-review-heading">
      <div><span className="director-review-kicker">PANEL DE DIRECCIÓN · {seccionDirector}</span><h1>Control de solicitudes</h1><p>Revisa y autoriza pedidos de {seccionDirector}.</p></div>
    </header>
    <div className="request-tabs director-request-tabs" role="tablist" aria-label="Tipo de solicitudes">
      <button type="button" role="tab" aria-selected={seccionActiva === 'papeleria'} className={seccionActiva === 'papeleria' ? 'active' : ''} onClick={() => setSeccionActiva('papeleria')}>Papelería <span>{solicitudesPapeleriaVisibles.length}</span></button>
      <button type="button" role="tab" aria-selected={seccionActiva === 'coffee'} className={seccionActiva === 'coffee' ? 'active' : ''} onClick={() => setSeccionActiva('coffee')}>Coffee Break <span>{coffeeVisible.length}</span></button>
      <button type="button" role="tab" aria-selected={seccionActiva === 'mantenimiento'} className={seccionActiva === 'mantenimiento' ? 'active' : ''} onClick={() => setSeccionActiva('mantenimiento')}>Mantenimiento <span>{mantenimientoVisible.length}</span></button>
    </div>
    <div className="director-review-metrics">
        <article className="panel"><span>Solicitudes</span><b>{bandejaDirector.length}</b></article>
        <article className="panel metric-pending"><span>Pendientes</span><b>{pendientesDirector}</b></article>
        <article className="panel metric-approved"><span>Aprobadas</span><b>{aprobadasDirector}</b></article>
        <article className="panel metric-delivered"><span>Entregadas</span><b>{entregadasDirector}</b></article>
    </div>
    <div className="director-review-layout">
      <aside className="director-inbox" aria-label="Bandeja de solicitudes">
        <div className="director-inbox-heading">
          <h2>Bandeja de solicitudes</h2>
          <span>{bandejaDirector.length} {bandejaDirector.length === 1 ? 'solicitud' : 'solicitudes'}</span>
        </div>
        <label className="director-search">
          <span aria-hidden="true">⌕</span>
          <input type="search" value={busqueda} onChange={evento => setBusqueda(evento.target.value)} placeholder="Buscar solicitud…" aria-label="Buscar por folio, persona o material" />
        </label>
        <div className="director-status-filters" role="group" aria-label="Filtrar solicitudes por estado">
          {(['Todas', 'Pendiente', 'Aprobado', 'Rechazado'] as const).map(filtro => {
            const cantidad = filtro === 'Todas' ? bandejaDirector.length : filtro === 'Pendiente' ? pendientesDirector : filtro === 'Aprobado' ? aprobadasDirector : rechazadasDirector
            return (
              <button type="button" key={filtro} className={filtroDirector === filtro ? 'active' : ''} aria-pressed={filtroDirector === filtro} onClick={() => setFiltroDirector(filtro)}>
                {filtro === 'Todas' ? 'Todas' : filtro === 'Pendiente' ? 'Pendientes' : filtro === 'Aprobado' ? 'Aprobadas' : 'Rechazadas'} <span>{cantidad}</span>
              </button>
            )
          })}
        </div>
        {bandejaFiltrada.length === 0 ? (
          <div className="director-board-empty">{busqueda ? 'No encontramos solicitudes que coincidan con la búsqueda.' : 'No hay solicitudes con este estado.'}</div>
        ) : (
          <div className="director-inbox-list">
            {bandejaFiltrada.map(item => {
              const seleccionada = seleccionadaDirector && `${seleccionadaDirector.detalle.tipo}-${seleccionadaDirector.key}` === `${item.detalle.tipo}-${item.key}`
              return (
                <button type="button" key={`${item.detalle.tipo}-${item.key}`} className={`director-inbox-item ${seleccionada ? 'selected' : ''}`} aria-pressed={Boolean(seleccionada)} onClick={() => setTarjetaSeleccionada(`${item.detalle.tipo}-${item.key}`)}>
                  <span className="director-inbox-avatar" aria-hidden="true">{item.solicitante.trim().charAt(0).toLocaleUpperCase('es-MX') || '?'}</span>
                  <span className="director-inbox-copy"><b>{item.solicitante}</b><small>{item.detalle.tipo === 'papeleria' ? 'Papelería' : item.detalle.tipo === 'coffee' ? 'Coffee Break' : 'Mantenimiento'} · {item.detalle.tipo === 'papeleria' ? item.detalle.solicitud.folio : item.detalle.solicitud.id}</small></span>
                  <span className={`director-status status-${item.estatus.toLocaleLowerCase('es-MX').replace(/ /g, '-')}`}>{item.estatus}</span>
                </button>
              )
            })}
          </div>
        )}
      </aside>
      {seleccionadaDirector ? <article className="director-detail">
          <div className="director-detail-heading"><div><h2>Detalle de solicitud</h2><p>{seleccionadaDirector.detalle.tipo === 'papeleria' ? seleccionadaDirector.detalle.solicitud.folio : seleccionadaDirector.detalle.solicitud.id}</p></div><span className={`director-status status-${seleccionadaDirector.estatus.toLocaleLowerCase('es-MX').replace(/ /g, '-')}`}>{seleccionadaDirector.estatus}</span></div>
          <dl className="director-detail-facts"><div><dt>Solicitante</dt><dd>{seleccionadaDirector.solicitante}</dd></div><div><dt>Sección</dt><dd>{seleccionadaDirector.detalle.solicitud.seccion}</dd></div><div className="fact-wide"><dt>{seleccionadaDirector.detalle.tipo === 'papeleria' ? 'Solicitada' : 'Recibida'}</dt><dd>{seleccionadaDirector.fecha}</dd></div></dl>
          {seleccionadaDirector.detalle.tipo === 'papeleria' && <><h3>Material solicitado</h3><ul className="director-material-list"><li className="director-material-head"><span>Material solicitado</span><b>Cantidad</b></li>{seleccionadaDirector.detalle.solicitud.materiales.map((material, indice) => <li key={`${material.producto}-${indice}`}><span>{material.producto}</span><b>{material.cantidad} {material.cantidad === 1 ? 'pza.' : 'pzas.'}</b></li>)}</ul></>}
          {seleccionadaDirector.detalle.tipo === 'coffee' && <><h3>Detalles del evento</h3><ul className="director-material-list"><li><span>Evento</span><b>{seleccionadaDirector.detalle.solicitud.evento || 'Sin especificar'}</b></li><li><span>Fecha y hora</span><b>{fechaLegible(seleccionadaDirector.detalle.solicitud.fecha)} · {seleccionadaDirector.detalle.solicitud.hora || 'Sin horario'}</b></li><li><span>Lugar</span><b>{seleccionadaDirector.detalle.solicitud.lugar || 'Sin especificar'}</b></li><li><span>Asistentes</span><b>{seleccionadaDirector.detalle.solicitud.personas}</b></li><li><span>Productos</span><b>{seleccionadaDirector.detalle.solicitud.productosSolicitados || seleccionadaDirector.detalle.solicitud.materiales.map(material => `${material.cantidad} × ${material.producto}`).join(', ') || 'Sin productos'}</b></li></ul></>}
          {seleccionadaDirector.detalle.tipo === 'mantenimiento' && <><h3>Detalle del reporte</h3><ul className="director-material-list"><li><span>Lugar</span><b>{seleccionadaDirector.detalle.solicitud.lugar || 'Sin especificar'}</b></li><li className="fact-wide"><span>Descripción</span><b>{seleccionadaDirector.detalle.solicitud.descripcion || 'Sin descripción'}</b></li></ul></>}
          {seleccionadaDirector.estatus === 'Pendiente' ? <div className="director-review-actions"><button type="button" className="request-reject" onClick={() => revisar(idDeSolicitud(seleccionadaDirector.detalle), 'Rechazada')}>Rechazar</button><button type="button" className="request-approve" onClick={() => revisar(idDeSolicitud(seleccionadaDirector.detalle), 'Autorizada')}>Autorizar</button></div> : seleccionadaDirector.estatus === 'Autorizada' && (seleccionadaDirector.detalle.tipo === 'coffee' || seleccionadaDirector.detalle.tipo === 'mantenimiento') ? <div className="director-review-actions"><button type="button" className="request-approve" onClick={() => reenviarAviso(seleccionadaDirector.detalle.solicitud.solicitudId)}>Reenviar aviso al solicitante</button></div> : null}
      </article> : <article className="director-detail director-empty-detail"><h2>{busqueda ? 'Sin resultados' : 'Selecciona una solicitud'}</h2><p>{busqueda ? 'Cambia la búsqueda o el filtro para ver solicitudes.' : 'Elige un elemento de la bandeja para ver sus detalles.'}</p></article>}
    </div>
  </main>

  return <>
    <header className="page-header">
      <div>
        <h1>Reporte general de solicitudes</h1>
        <p>{seccionDirector ? `Solicitudes de ${seccionDirector}. ${seccionActiva === 'papeleria' ? (nombreMes ? `Materiales solicitados durante ${nombreMes}.` : 'Selecciona un mes para consultar las solicitudes.') : seccionActiva === 'coffee' ? 'Solicitudes recibidas para Coffee Break.' : 'Reportes de mantenimiento recibidos.'}` : seccionActiva === 'papeleria' ? (nombreMes ? `Materiales solicitados durante ${nombreMes}.` : 'Selecciona un mes para consultar las solicitudes.') : seccionActiva === 'coffee' ? 'Consulta las solicitudes recibidas para Coffee Break.' : 'Consulta los reportes de mantenimiento recibidos.'}</p>
      </div>
      {seccionActiva === 'papeleria' && <label className="month-control">Mes del reporte
        <input type="month" required value={mes} onChange={evento => setMes(evento.target.value)} />
      </label>}
    </header>
    <div className="request-tabs" role="tablist" aria-label="Tipo de solicitudes">
      <button type="button" role="tab" aria-selected={seccionActiva === 'papeleria'} className={seccionActiva === 'papeleria' ? 'active' : ''} onClick={() => setSeccionActiva('papeleria')}>
        Papelería <span>{pedidos.length}</span>
      </button>
      <button type="button" role="tab" aria-selected={seccionActiva === 'coffee'} className={seccionActiva === 'coffee' ? 'active' : ''} onClick={() => setSeccionActiva('coffee')}>
        Coffee Break <span>{coffeeVisible.length}</span>
      </button>
      <button type="button" role="tab" aria-selected={seccionActiva === 'mantenimiento'} className={seccionActiva === 'mantenimiento' ? 'active' : ''} onClick={() => setSeccionActiva('mantenimiento')}>
        Mantenimiento <span>{mantenimientoVisible.length}</span>
      </button>
    </div>
    {seccionActiva === 'papeleria' && <>
    <div className="authorization-summary">
      <div className="panel"><small>Solicitudes del mes</small><b>{pedidos.length}</b></div>
      <div className="panel"><small>Unidades solicitadas</small><b>{total}</b></div>
      <div className="panel"><small>Solicitantes</small><b>{new Set(pedidos.map(s => s.solicitante.trim().toLocaleLowerCase('es-MX'))).size}</b></div>
    </div>
    <div className="table panel">
      <table className="requests-report-table">
        <thead><tr>
          <th scope="col">Pedido</th>
          <th scope="col">Solicitante</th>
          <th scope="col">Materiales</th>
          <th scope="col">Acción</th>
        </tr></thead>
        <tbody>
          {filas.length === 0 && <tr><td colSpan={4} className="report-empty">No hay solicitudes registradas para este mes.</td></tr>}
          {pedidos.map(pedido => <tr key={pedido.id}>
            <td className="request-order-cell"><b>{pedido.folio}</b><small>{fechaLegible(pedido.fecha)}</small><span className={`status ${pedido.estatus === 'Rechazada' ? 'rechazada' : pedido.estatus === 'Autorizada' ? 'autorizada' : 'pendiente'}`}>{pedido.estatus}</span></td>
            <td className="requester-cell"><b>{pedido.solicitante}</b><small>{pedido.seccion}</small></td>
            <td><div className="request-material-summary">{pedido.materiales.slice(0, 2).map((material, i) => <span key={`${material.producto}-${i}`}><b>{material.cantidad} ×</b> {material.producto}</span>)}{pedido.materiales.length > 2 && <small>y {pedido.materiales.length - 2} materiales más</small>}<small>{pedido.materiales.length} {pedido.materiales.length === 1 ? 'producto' : 'productos'} · {pedido.materiales.reduce((suma, material) => suma + material.cantidad, 0)} unidades</small></div></td>
            <td><button type="button" className="request-detail-trigger" onClick={() => setDetalle({ tipo: 'papeleria', solicitud: pedido })}>Ver pedido</button></td>
          </tr>)}
        </tbody>
      </table>
    </div>
    </>}
    {seccionActiva === 'coffee' && <>
      <div className="authorization-summary">
        <div className="panel"><small>Solicitudes recibidas</small><b>{coffeeVisible.length}</b></div>
        <div className="panel"><small>Pendientes de revisar</small><b>{coffeeVisible.filter(s => s.estatus === 'Pendiente').length}</b></div>
        <div className="panel"><small>Personas solicitantes</small><b>{new Set(coffeeVisible.map(s => s.solicitante.trim().toLocaleLowerCase('es-MX'))).size}</b></div>
      </div>
      <div className="table panel">
        <table className="requests-report-table">
          <thead><tr><th scope="col">Pedido</th><th scope="col">Solicitante</th><th scope="col">Detalles del evento</th><th scope="col">Acción</th></tr></thead>
          <tbody>
            {!coffeeVisible.length && <tr><td colSpan={4} className="report-empty">No hay solicitudes de Coffee Break registradas.</td></tr>}
            {coffeeVisible.map(s => <tr key={s.id}>
              <td className="request-order-cell"><b>{s.id}</b><small>Solicitado: {fechaLegible(s.recibidoEn)}</small><span className={`status ${s.estatus === 'Rechazada' ? 'rechazada' : s.estatus === 'Autorizada' ? 'autorizada' : 'pendiente'}`}>{s.estatus}</span></td>
              <td className="requester-cell"><b>{s.solicitante}</b><small>{s.seccion}</small></td>
              <td><div className="request-material-summary"><span><b>Evento:</b> {s.evento || 'Sin nombre'}</span><span><b>Fecha:</b> {fechaLegible(s.fecha)} · <b>Asistentes:</b> {s.personas}</span><span><b>Lugar:</b> {s.lugar || 'Sin especificar'} · {s.hora || 'Sin horario'}</span>{s.productosSolicitados && <span><b>Productos y cantidades:</b> {s.productosSolicitados}</span>}{s.materiales.slice(0, 2).map((m, i) => <span key={`${m.producto}-${i}`}><b>{m.cantidad} ×</b> {m.producto}</span>)}{s.materiales.length > 2 && <small>y {s.materiales.length - 2} productos más</small>}{!s.productosSolicitados && <small>{s.materiales.length} {s.materiales.length === 1 ? 'producto' : 'productos'} solicitados</small>}</div></td>
              <td><button type="button" className="request-detail-trigger" onClick={() => setDetalle({ tipo: 'coffee', solicitud: s })}>Ver pedido</button></td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </>}
    {seccionActiva === 'mantenimiento' && <>
      <div className="authorization-summary">
        <div className="panel"><small>Reportes recibidos</small><b>{mantenimientoVisible.length}</b></div>
        <div className="panel"><small>Pendientes de revisar</small><b>{mantenimientoVisible.filter(s => s.estatus === 'Pendiente').length}</b></div>
        <div className="panel"><small>Personas solicitantes</small><b>{new Set(mantenimientoVisible.map(s => s.solicitante.trim().toLocaleLowerCase('es-MX'))).size}</b></div>
      </div>
      <div className="table panel">
        <table className="requests-report-table">
          <thead><tr><th scope="col">Reporte</th><th scope="col">Solicitante</th><th scope="col">Problema reportado</th><th scope="col">Acción</th></tr></thead>
          <tbody>
            {!mantenimientoVisible.length && <tr><td colSpan={4} className="report-empty">No hay reportes de mantenimiento registrados.</td></tr>}
            {mantenimientoVisible.map(s => <tr key={s.id}>
              <td className="request-order-cell"><b>{s.id}</b><small>Reportado: {fechaLegible(s.recibidoEn)}</small><span className={`status ${s.estatus === 'Rechazada' ? 'rechazada' : s.estatus === 'Autorizada' ? 'autorizada' : 'pendiente'}`}>{s.estatus}</span></td>
              <td className="requester-cell"><b>{s.solicitante}</b><small>{s.seccion}</small></td>
              <td><div className="request-material-summary"><span><b>Lugar:</b> {s.lugar || 'Sin especificar'}</span><span>{s.descripcion || 'Sin descripción'}</span></div></td>
              <td><button type="button" className="request-detail-trigger" onClick={() => setDetalle({ tipo: 'mantenimiento', solicitud: s })}>Ver reporte</button></td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </>}
    <dialog ref={dialogo} className="request-detail-dialog" onClose={() => setDetalle(null)} aria-labelledby="request-detail-title">
      {detalle && <>
        <header className="request-detail-header">
          <div><span className="coffee-kicker">DETALLE DE SOLICITUD</span><h2 id="request-detail-title">{detalle.tipo === 'papeleria' ? `Pedido ${detalle.solicitud.folio}` : `Solicitud ${detalle.solicitud.id}`}</h2></div>
          <button type="button" className="request-detail-close" aria-label="Cerrar detalle" onClick={cerrarDetalle}>×</button>
        </header>
        <div className="request-detail-content">
          {detalle.tipo === 'papeleria' && <>
            <div className="request-detail-status"><span className={`status ${detalle.solicitud.estatus === 'Rechazada' ? 'rechazada' : detalle.solicitud.estatus === 'Autorizada' ? 'autorizada' : 'pendiente'}`}>{detalle.solicitud.estatus}</span><span>Fecha: {detalle.solicitud.fecha}</span></div>
            <dl className="request-detail-grid"><div><dt>Solicitante</dt><dd>{detalle.solicitud.solicitante}</dd></div><div><dt>Correo</dt><dd>{detalle.solicitud.correo}</dd></div><div><dt>Sección</dt><dd>{detalle.solicitud.seccion}</dd></div><div><dt>Artículos</dt><dd>{detalle.solicitud.cantidad}</dd></div></dl>
            <h3>Materiales solicitados</h3><ul className="request-detail-materials">{detalle.solicitud.materiales.map((m, i) => <li key={`${m.producto}-${i}`}><span>{m.producto}</span><b>{m.cantidad} {m.cantidad === 1 ? 'pieza' : 'piezas'}</b></li>)}</ul>
            {detalle.solicitud.estatus === 'Pendiente' && <div className="request-detail-actions"><button type="button" className="request-reject" onClick={() => resolverDetalle(detalle.solicitud.id, 'Rechazada')}>Rechazar</button><button type="button" className="request-approve" onClick={() => resolverDetalle(detalle.solicitud.id, 'Autorizada')}>Aprobar solicitud</button></div>}
          </>}
          {detalle.tipo === 'coffee' && <>
            <div className="request-detail-status"><span className={`status ${detalle.solicitud.estatus === 'Rechazada' ? 'rechazada' : detalle.solicitud.estatus === 'Autorizada' ? 'autorizada' : 'pendiente'}`}>{detalle.solicitud.estatus}</span><span>Recibida: {new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(detalle.solicitud.recibidoEn))}</span></div>
            <dl className="request-detail-grid"><div><dt>Solicitante</dt><dd>{detalle.solicitud.solicitante}</dd></div><div><dt>Correo</dt><dd>{detalle.solicitud.correo}</dd></div><div><dt>Sección</dt><dd>{detalle.solicitud.seccion}</dd></div><div><dt>Evento</dt><dd>{detalle.solicitud.evento || '—'}</dd></div><div><dt>Fecha del evento</dt><dd>{detalle.solicitud.fecha}</dd></div><div><dt>Asistentes</dt><dd>{detalle.solicitud.personas}</dd></div><div><dt>Lugar</dt><dd>{detalle.solicitud.lugar}</dd></div><div><dt>Hora</dt><dd>{detalle.solicitud.hora}</dd></div></dl>
            <h3>Productos y cantidades solicitados</h3>{detalle.solicitud.productosSolicitados ? <div className="request-detail-notes"><p>{detalle.solicitud.productosSolicitados}</p></div> : <ul className="request-detail-materials">{detalle.solicitud.materiales.map((m, i) => <li key={`${m.producto}-${i}`}><span>{m.producto}</span><b>{m.cantidad}</b></li>)}</ul>}
            <div className="request-detail-notes"><b>Notas</b><p>{detalle.solicitud.descripcion?.trim() || 'Sin notas adicionales.'}</p></div>
            {detalle.solicitud.estatus === 'Pendiente' && <><p className="muted">Al autorizar, se avisará por correo al solicitante que el material está listo.</p><div className="request-detail-actions"><button type="button" className="request-reject" onClick={() => resolverDetalle(detalle.solicitud.solicitudId, 'Rechazada')}>Rechazar</button><button type="button" className="request-approve" onClick={() => resolverDetalle(detalle.solicitud.solicitudId, 'Autorizada')}>Autorizar y avisar</button></div></>}
            {detalle.solicitud.estatus === 'Autorizada' && <div className="request-detail-actions"><button type="button" className="request-approve" onClick={() => reenviarAviso(detalle.solicitud.solicitudId)}>Reenviar aviso al solicitante</button></div>}
          </>}
          {detalle.tipo === 'mantenimiento' && <>
            <div className="request-detail-status"><span className={`status ${detalle.solicitud.estatus === 'Rechazada' ? 'rechazada' : detalle.solicitud.estatus === 'Autorizada' ? 'autorizada' : 'pendiente'}`}>{detalle.solicitud.estatus}</span><span>Recibida: {new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(detalle.solicitud.recibidoEn))}</span></div>
            <dl className="request-detail-grid"><div><dt>Solicitante</dt><dd>{detalle.solicitud.solicitante}</dd></div><div><dt>Correo</dt><dd>{detalle.solicitud.correo}</dd></div><div><dt>Sección</dt><dd>{detalle.solicitud.seccion}</dd></div><div><dt>Fecha reportada</dt><dd>{detalle.solicitud.fecha}</dd></div><div className="request-detail-wide"><dt>Lugar</dt><dd>{detalle.solicitud.lugar}</dd></div></dl>
            <div className="request-detail-notes"><b>Descripción del problema</b><p>{detalle.solicitud.descripcion}</p></div>
            {detalle.solicitud.estatus === 'Pendiente' && <><p className="muted">Al autorizar, se avisará por correo al solicitante que el material está listo.</p><div className="request-detail-actions"><button type="button" className="request-reject" onClick={() => resolverDetalle(detalle.solicitud.solicitudId, 'Rechazada')}>Rechazar</button><button type="button" className="request-approve" onClick={() => resolverDetalle(detalle.solicitud.solicitudId, 'Autorizada')}>Autorizar y avisar</button></div></>}
            {detalle.solicitud.estatus === 'Autorizada' && <div className="request-detail-actions"><button type="button" className="request-approve" onClick={() => reenviarAviso(detalle.solicitud.solicitudId)}>Reenviar aviso al solicitante</button></div>}
          </>}
        </div>
      </>}
    </dialog>
  </>
}
