import { Header } from '../components/Header'
import { StatusBadge } from '../components/StatusBadge'
import { productos } from '../data/productos'
import type { Pedido } from '../types'

interface Props { pedidos: Pedido[]; aprobar:(p:Pedido)=>void; rechazar:(p:Pedido)=>void; error:string }
export function DirectorTemplate({ pedidos, aprobar, rechazar, error }: Props) {
  return <><Header contexto="Director • Solicitudes"/><main className="page soft-page">
    <h1>Solicitudes recibidas</h1><p className="subtitle">Las solicitudes nuevas aparecen aquí automáticamente.</p>
    {error && <p role="alert">{error}</p>}
    <div className="stats"><div><small>Pendientes</small><b>{pedidos.filter(p=>p.estado==='Pendiente').length}</b></div><div><small>Aprobadas</small><b>{pedidos.filter(p=>p.estado==='Aprobado').length}</b></div><div><small>Rechazadas</small><b className="red">{pedidos.filter(p=>p.estado==='Rechazado').length}</b></div></div>
    {!pedidos.length && <section className="card director-card"><p>Aún no hay solicitudes. Cuando un encargado envíe una, aparecerá aquí.</p></section>}
    {pedidos.map(p=>{const items=productos.filter(x=>p.cantidades[x.id]>0);return <section className="card director-card" key={p.id}><div className="card-heading"><div><h2>Solicitud #{p.id}</h2><small>Enviada el {p.fecha}</small></div><StatusBadge estado={p.estado}/></div>
      <div className="person"><strong>{p.solicitante.nombre}</strong><b>{p.solicitante.seccion}</b><span>{p.solicitante.correo}</span></div><h3>Material solicitado</h3>{items.map(x=><div className="material-row" key={x.id}><span>{x.nombre}</span><b>{p.cantidades[x.id]} {p.cantidades[x.id]===1?'pieza':'piezas'}</b></div>)}
      {p.estado==='Pendiente'&&<div className="actions"><button className="btn btn-danger" onClick={()=>rechazar(p)}>Rechazar</button><button className="btn btn-primary" onClick={()=>aprobar(p)}>Aprobar solicitud</button></div>}
    </section>})}</main></>
}
