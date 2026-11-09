import { Header } from '../components/Header'
import { StatusBadge } from '../components/StatusBadge'
import type { Pedido } from '../types'

interface Props { pedido: Pedido; preparar:()=>void; listo:()=>void }

export function CajeroTemplate({ pedido, preparar, listo }: Props) {
  const cantidad=Object.values(pedido.cantidades).reduce((a,b)=>a+b,0)
  return <><Header contexto="Cajero • Centro de pedidos"/><main className="page soft-page">
    <div className="page-title-row"><div><h1>Pedidos aprobados</h1><p className="subtitle">Prepara los materiales y avisa directamente al solicitante.</p></div><input className="control search-order" placeholder="Buscar pedido..."/></div>
    <div className="filters"><button className="active">Todos 6</button><button>Aprobados 3</button><button>Preparando 2</button><button>Listos 1</button></div>
    <div className="orders-table"><div className="table-row table-head"><span>PEDIDO</span><span>SOLICITANTE</span><span>SECCIÓN</span><span>MATERIALES</span><span>ESTADO</span><span>ACCIÓN</span></div>
      <div className="table-row"><b>#{pedido.id}</b><span>{pedido.solicitante.nombre}</span><span>{pedido.solicitante.seccion}</span><span>{cantidad} artículos</span><StatusBadge estado={pedido.estado}/><span>
        {pedido.estado==='Aprobado'&&<button className="btn btn-soft" onClick={preparar}>Comenzar preparación</button>}{pedido.estado==='Preparando'&&<button className="btn btn-primary" onClick={listo}>Marcar como listo</button>}{pedido.estado==='Listo'&&<button className="btn btn-soft">Ver pedido</button>}</span></div>
      {[['PAP-0245','Mariana López Ruiz','Kínder','12 artículos','Preparando'],['PAP-0241','Carlos Hernández','Secundaria','5 artículos','Pendiente'],['PAP-0239','Fernanda García','Preparatoria','9 artículos','Listo']].map(r=><div className="table-row muted-row" key={r[0]}><b>#{r[0]}</b><span>{r[1]}</span><span>{r[2]}</span><span>{r[3]}</span><span className="fake-badge">{r[4]}</span><span><button className="btn btn-soft">Ver detalle</button></span></div>)}
    </div><div className="bottom-notice">Al marcar “Pedido listo”, la notificación se enviará al teléfono del solicitante, no al director.</div>
  </main></>
}
