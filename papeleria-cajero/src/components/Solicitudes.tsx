import { useMemo, useState } from 'react'
import type { Solicitud } from '../types'

function mesDeFecha(fecha: string): string {
  const iso = /^(\d{4})-(\d{2})-\d{2}(?:T.*)?$/.exec(fecha)
  if (iso) return `${iso[1]}-${iso[2]}`
  const local = /^\d{1,2}\/(\d{1,2})\/(\d{4})$/.exec(fecha)
  return local ? `${local[2]}-${local[1].padStart(2, '0')}` : ''
}
export function fechaLocal() {
  const partes = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Monterrey', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  return ['year', 'month', 'day'].map(tipo => partes.find(p => p.type === tipo)?.value).join('-')
}
export function Solicitudes({ solicitudes }: { solicitudes: Solicitud[] }) {
  const [mes, setMes] = useState(() => fechaLocal().slice(0, 7))
  const pedidos = useMemo(() => solicitudes.filter(s => mesDeFecha(s.fecha) === mes), [solicitudes, mes])
  const filas = pedidos.flatMap(s => s.materiales.map((material, indice) => ({ ...material, solicitante: s.solicitante, clave: `${s.id}-${indice}` })))
  const total = filas.reduce((cantidad, material) => cantidad + material.cantidad, 0)
  const nombreMes = /^\d{4}-\d{2}$/.test(mes) ? new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' }).format(new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)) - 1, 1)) : ''
  return <section className="report-section">
    <header className="page-header"><div><h2>Reporte general de solicitudes</h2><p>{nombreMes ? `Materiales solicitados durante ${nombreMes}.` : 'Selecciona un mes para consultar las solicitudes.'}</p></div><label className="month-control">Mes del reporte<input type="month" required value={mes} onChange={e => setMes(e.target.value)} /></label></header>
    <div className="authorization-summary"><div className="panel"><small>Solicitudes del mes</small><b>{pedidos.length}</b></div><div className="panel"><small>Unidades solicitadas</small><b>{total}</b></div><div className="panel"><small>Solicitantes</small><b>{new Set(pedidos.map(s => s.solicitante.trim().toLocaleLowerCase('es-MX'))).size}</b></div></div>
    <div className="table panel"><table><thead><tr><th scope="col">Material solicitado</th><th scope="col">Cantidad</th><th scope="col">Quién lo pidió</th></tr></thead><tbody>{filas.length === 0 && <tr><td colSpan={3} className="report-empty">No hay solicitudes registradas para este mes.</td></tr>}{filas.map(fila => <tr key={fila.clave}><td>{fila.producto}</td><td>{fila.cantidad}</td><td>{fila.solicitante}</td></tr>)}</tbody></table></div>
  </section>
}
