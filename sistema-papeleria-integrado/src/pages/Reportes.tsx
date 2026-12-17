import { useMemo, useState } from 'react'
import type { Solicitud, SolicitudCoffeeBreak, SolicitudMantenimiento, VentaReporte } from '../types'

type TipoReporte = 'papeleria' | 'coffee' | 'mantenimiento' | 'ventas'

function mesActual() {
  const partes = new Intl.DateTimeFormat('es-MX', {
    timeZone: 'America/Monterrey',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date())

  return partes.find((parte) => parte.type === 'year')?.value + '-' + partes.find((parte) => parte.type === 'month')?.value
}

function obtenerMesSolicitud(fecha: string) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(fecha)
  if (iso) {
    if (!fecha.includes('T')) return iso[1] + '-' + iso[2]
    const date = new Date(fecha)
    if (Number.isNaN(date.getTime())) return iso[1] + '-' + iso[2]
    const parts = new Intl.DateTimeFormat('en', { timeZone: 'America/Monterrey', year: 'numeric', month: '2-digit' }).formatToParts(date)
    return parts.find((part) => part.type === 'year')?.value + '-' + parts.find((part) => part.type === 'month')?.value
  }

  const local = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(fecha)
  if (!local) return ''
  const firstNumber = Number(fecha.split('/')[0])
  const month = Number(local[1]) > 12 ? firstNumber : Number(local[1])
  return month >= 1 && month <= 12 ? local[3] + '-' + String(month).padStart(2, '0') : ''
}

function mostrarFechaSolicitud(fecha: string) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(fecha)
  if (iso) {
    const date = fecha.includes('T') ? new Date(fecha) : new Date(fecha + 'T12:00:00')
    return new Intl.DateTimeFormat('es-MX', {
      dateStyle: 'medium',
      timeZone: fecha.includes('T') ? 'America/Monterrey' : undefined,
    }).format(date)
  }

  const local = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(fecha)
  if (local) {
    const first = Number(local[1])
    const second = Number(local[2])
    const day = second > 12 ? second : first
    const month = second > 12 ? first : second
    return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' })
      .format(new Date(Number(local[3]), month - 1, day, 12))
  }
  return fecha
}

function nombreDelMes(valor: string) {
  if (!/^\d{4}-\d{2}$/.test(valor)) return ''
  return new Intl.DateTimeFormat('es-MX', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(valor + '-01T12:00:00Z'))
}

function claseEstado(estado: string) {
  if (estado === 'Autorizada' || estado === 'Entregado') return 'autorizada'
  if (estado === 'Rechazada') return 'rechazada'
  return 'pendiente'
}

export function Reportes({
  solicitudes,
  solicitudesCoffeeBreak,
  solicitudesMantenimiento,
  ventas,
  errorVentas,
  puedeVerVentas,
}: {
  solicitudes: Solicitud[]
  solicitudesCoffeeBreak: SolicitudCoffeeBreak[]
  solicitudesMantenimiento: SolicitudMantenimiento[]
  ventas: VentaReporte[]
  errorVentas: string
  puedeVerVentas: boolean
}) {
  const [mesSeleccionado, setMesSeleccionado] = useState(mesActual)
  const [tipoReporte, setTipoReporte] = useState<TipoReporte>('papeleria')

  const papeleriaDelMes = useMemo(
    () => solicitudes.filter((solicitud) => obtenerMesSolicitud(solicitud.fecha) === mesSeleccionado),
    [solicitudes, mesSeleccionado],
  )
  const coffeeDelMes = useMemo(
    () => solicitudesCoffeeBreak.filter((solicitud) => obtenerMesSolicitud(solicitud.recibidoEn) === mesSeleccionado),
    [solicitudesCoffeeBreak, mesSeleccionado],
  )
  const mantenimientoDelMes = useMemo(
    () => solicitudesMantenimiento.filter((solicitud) => obtenerMesSolicitud(solicitud.recibidoEn) === mesSeleccionado),
    [solicitudesMantenimiento, mesSeleccionado],
  )
  const ventasDelMes = useMemo(
    () => ventas.filter((venta) => obtenerMesSolicitud(venta.fecha) === mesSeleccionado),
    [ventas, mesSeleccionado],
  )

  const nombreTipo = tipoReporte === 'papeleria' ? 'Papelería' : tipoReporte === 'coffee' ? 'Coffee Break' : tipoReporte === 'mantenimiento' ? 'Mantenimiento' : 'Ventas'
  const totalSolicitudes = tipoReporte === 'papeleria' ? papeleriaDelMes.length : tipoReporte === 'coffee' ? coffeeDelMes.length : tipoReporte === 'mantenimiento' ? mantenimientoDelMes.length : ventasDelMes.length
  const solicitantes = tipoReporte === 'papeleria'
    ? papeleriaDelMes.map((solicitud) => solicitud.solicitante)
    : tipoReporte === 'coffee'
      ? coffeeDelMes.map((solicitud) => solicitud.solicitante)
      : tipoReporte === 'mantenimiento'
        ? mantenimientoDelMes.map((solicitud) => solicitud.solicitante)
        : ventasDelMes.map((venta) => venta.comprador)
  const personasSolicitantes = new Set(solicitantes.map((nombre) => nombre.trim().toLocaleLowerCase('es-MX'))).size
  const metricLabel = tipoReporte === 'papeleria' ? 'Unidades solicitadas' : tipoReporte === 'coffee' ? 'Personas asistentes' : tipoReporte === 'mantenimiento' ? 'Áreas reportadas' : 'Total vendido'
  const metricValue = tipoReporte === 'papeleria'
    ? papeleriaDelMes.reduce((total, solicitud) => total + (solicitud.materiales?.length ? solicitud.materiales.reduce((suma, material) => suma + material.cantidad, 0) : solicitud.cantidad), 0)
    : tipoReporte === 'coffee'
      ? coffeeDelMes.reduce((total, solicitud) => total + solicitud.personas, 0)
      : tipoReporte === 'mantenimiento'
        ? new Set(mantenimientoDelMes.map((solicitud) => solicitud.lugar.trim().toLocaleLowerCase('es-MX')).filter(Boolean)).size
        : ventasDelMes.reduce((total, venta) => total + venta.total, 0)

  return <>
    <header className="page-header reports-header">
      <div>
        <span className="reports-eyebrow">ADMINISTRACIÓN</span>
        <h1>Reportes</h1>
        <p>Consulta solicitudes y ventas por mes.</p>
      </div>
      <label className="month-control reports-month-control">
        Mes del reporte
        <input type="month" value={mesSeleccionado} onChange={(evento) => setMesSeleccionado(evento.target.value)} />
      </label>
    </header>

    <div className="request-tabs reports-tabs" role="tablist" aria-label="Tipo de reporte">
      <button type="button" role="tab" aria-selected={tipoReporte === 'papeleria'} className={tipoReporte === 'papeleria' ? 'active' : ''} onClick={() => setTipoReporte('papeleria')}>Papelería <span>{papeleriaDelMes.length}</span></button>
      <button type="button" role="tab" aria-selected={tipoReporte === 'coffee'} className={tipoReporte === 'coffee' ? 'active' : ''} onClick={() => setTipoReporte('coffee')}>Coffee Break <span>{coffeeDelMes.length}</span></button>
      <button type="button" role="tab" aria-selected={tipoReporte === 'mantenimiento'} className={tipoReporte === 'mantenimiento' ? 'active' : ''} onClick={() => setTipoReporte('mantenimiento')}>Mantenimiento <span>{mantenimientoDelMes.length}</span></button>
      {puedeVerVentas && <button type="button" role="tab" aria-selected={tipoReporte === 'ventas'} className={tipoReporte === 'ventas' ? 'active' : ''} onClick={() => setTipoReporte('ventas')}>Ventas <span>{ventasDelMes.length}</span></button>}
    </div>

    {tipoReporte === 'ventas' && errorVentas && <p className="delivery-message error" role="alert">{errorVentas}</p>}

    <section className={'reports-summary' + (tipoReporte === 'ventas' ? ' reports-summary-sales' : '')} aria-label={'Resumen de ' + nombreTipo}>
      <article className="panel reports-stat">
        <span className="reports-stat-icon" aria-hidden="true">↗</span>
        <div><small>{tipoReporte === 'ventas' ? 'Ventas registradas' : 'Solicitudes'}</small><strong>{totalSolicitudes}</strong></div>
      </article>
      <article className="panel reports-stat">
        <span className="reports-stat-icon reports-stat-icon-gold" aria-hidden="true">▦</span>
        <div><small>{metricLabel}</small><strong>{tipoReporte === 'ventas' ? new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(metricValue) : metricValue}</strong></div>
      </article>
      <article className="panel reports-stat">
        <span className="reports-stat-icon reports-stat-icon-green" aria-hidden="true">♙</span>
        <div><small>{tipoReporte === 'ventas' ? 'Compras de maestros' : 'Personas solicitantes'}</small><strong>{tipoReporte === 'ventas' ? ventasDelMes.filter((venta) => venta.comprador.toLocaleLowerCase('es-MX').includes('maestro')).length : personasSolicitantes}</strong></div>
      </article>
      {tipoReporte === 'ventas' && <article className="panel reports-stat">
        <span className="reports-stat-icon reports-stat-icon-blue" aria-hidden="true">♙</span>
        <div><small>Compras de alumnos</small><strong>{ventasDelMes.filter((venta) => venta.comprador.toLocaleLowerCase('es-MX').includes('alumno')).length}</strong></div>
      </article>}
    </section>

    <section className="reports-results" aria-labelledby="reports-results-title">
      <div className="reports-section-heading">
        <div>
          <h2 id="reports-results-title">{nombreTipo} de {nombreDelMes(mesSeleccionado) || 'este mes'}</h2>
        </div>
      </div>

      <div className="reports-list panel">
        <div className="reports-list-header" aria-hidden="true">
          {tipoReporte === 'ventas' ? <><span>Folio y fecha</span><span>Comprador</span><span>Productos vendidos</span><span>Total</span></> : <><span>Solicitud</span><span>Solicitante</span><span>Resumen</span><span>Estado</span></>}
        </div>
        {tipoReporte === 'papeleria' && papeleriaDelMes.map((solicitud) => {
          const materiales = solicitud.materiales?.length
            ? solicitud.materiales
            : [{ producto: solicitud.producto, cantidad: solicitud.cantidad }]
          const unidades = materiales.reduce((total, material) => total + material.cantidad, 0)
          return <article className="reports-list-row" key={solicitud.id}>
            <div className="reports-order"><strong>{solicitud.folio}</strong><small>{mostrarFechaSolicitud(solicitud.fecha)}</small></div>
            <div className="reports-requester"><strong>{solicitud.solicitante}</strong><small>{solicitud.seccion}</small></div>
            <div className="reports-description">
              <strong>{materiales.length} {materiales.length === 1 ? 'producto' : 'productos'} · {unidades} {unidades === 1 ? 'unidad' : 'unidades'}</strong>
              <small>{materiales.slice(0, 3).map((material) => material.cantidad + ' × ' + material.producto).join(' · ')}{materiales.length > 3 ? ' · y ' + (materiales.length - 3) + ' más' : ''}</small>
            </div>
            <span className={'status ' + claseEstado(solicitud.estatus)}>{solicitud.estatus}</span>
          </article>
        })}
        {tipoReporte === 'coffee' && coffeeDelMes.map((solicitud) => <article className="reports-list-row" key={solicitud.solicitudId}>
          <div className="reports-order"><strong>{solicitud.id}</strong><small>Solicitada {mostrarFechaSolicitud(solicitud.recibidoEn)}</small></div>
          <div className="reports-requester"><strong>{solicitud.solicitante}</strong><small>{solicitud.seccion}</small></div>
          <div className="reports-description">
            <strong>{solicitud.evento || 'Coffee Break'} · {solicitud.personas} {solicitud.personas === 1 ? 'asistente' : 'asistentes'}</strong>
            <small>{mostrarFechaSolicitud(solicitud.fecha)} · {solicitud.hora} · {solicitud.lugar}</small>
            {(solicitud.productosSolicitados || solicitud.materiales.length > 0) && <small>Material: {solicitud.productosSolicitados || solicitud.materiales.map((material) => material.cantidad + ' × ' + material.producto).join(' · ')}</small>}
          </div>
          <span className={'status ' + claseEstado(solicitud.estatus)}>{solicitud.estatus}</span>
        </article>)}
        {tipoReporte === 'mantenimiento' && mantenimientoDelMes.map((solicitud) => <article className="reports-list-row" key={solicitud.solicitudId}>
          <div className="reports-order"><strong>{solicitud.id}</strong><small>Reportado {mostrarFechaSolicitud(solicitud.recibidoEn)}</small></div>
          <div className="reports-requester"><strong>{solicitud.solicitante}</strong><small>{solicitud.seccion}</small></div>
          <div className="reports-description">
            <strong>{solicitud.lugar || 'Lugar no especificado'}</strong>
            <small>{solicitud.descripcion || 'Sin descripción adicional.'}</small>
          </div>
          <span className={'status ' + claseEstado(solicitud.estatus)}>{solicitud.estatus}</span>
        </article>)}
        {tipoReporte === 'ventas' && ventasDelMes.map((venta) => <article className="reports-list-row sales-report-row" key={venta.folio}>
          <div className="reports-order"><strong>{venta.folio}</strong><small>{mostrarFechaSolicitud(venta.fecha)}</small></div>
          <div className="reports-requester"><strong>{venta.comprador}</strong><small>Compra registrada en caja</small></div>
          <div className="reports-description">
            <strong>{venta.materiales.length} {venta.materiales.length === 1 ? 'producto' : 'productos'} · {venta.materiales.reduce((total, item) => total + item.cantidad, 0)} unidades</strong>
            <small>{venta.materiales.slice(0, 3).map((item) => `${item.cantidad} × ${item.producto}`).join(' · ')}{venta.materiales.length > 3 ? ` · y ${venta.materiales.length - 3} más` : ''}</small>
            <small>Recibido {new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(venta.recibido)} · Cambio {new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(venta.cambio)}</small>
          </div>
          <strong className="sales-report-total">{new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(venta.total)}</strong>
        </article>)}
        {totalSolicitudes === 0 && <p className="reports-empty">No hay registros de {nombreTipo} para {nombreDelMes(mesSeleccionado) || 'el mes seleccionado'}.</p>}
      </div>
    </section>
  </>
}
