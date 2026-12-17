import { Header } from '../components/Header'
import { StatusBadge } from '../components/StatusBadge'
import { productos } from '../data/productos'
import type { Pedido } from '../types'

interface Props { pedido: Pedido; aprobar:()=>void; rechazar:()=>void }

export function DirectorTemplate({ pedido, aprobar, rechazar }: Props) {
  const items=productos.filter(p=>pedido.cantidades[p.id]>0)
  return <><Header contexto={`Director • ${pedido.solicitante.seccion}`}/><main className="page soft-page">
    <h1>Solicitudes de {pedido.solicitante.seccion}</h1><p className="subtitle">Revisa los materiales antes de autorizar su preparación.</p>
    <div className="stats"><div><small>Pendientes</small><b>3</b></div><div><small>Aprobadas esta semana</small><b>8</b></div><div><small>Rechazadas</small><b className="red">1</b></div></div>
    <section className="card director-card"><div className="card-heading"><div><h2>Solicitud #{pedido.id}</h2><small>Enviada el {pedido.fecha}</small></div><StatusBadge estado={pedido.estado}/></div>
      <div className="person"><strong>{pedido.solicitante.nombre}</strong><b>{pedido.solicitante.seccion}</b><span>{pedido.solicitante.telefono}</span></div>
      <h3>Material solicitado</h3>{items.map(p=><div className="material-row" key={p.id}><span>{p.nombre}</span><b>{pedido.cantidades[p.id]} {pedido.cantidades[p.id]===1?'pieza':'piezas'}</b></div>)}
      {pedido.estado==='Pendiente' && <div className="actions"><button className="btn btn-danger" onClick={rechazar}>Rechazar</button><button className="btn btn-primary" onClick={aprobar}>Aprobar solicitud</button></div>}
    </section></main></>
}
