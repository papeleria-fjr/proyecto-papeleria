import { Header } from '../components/Header'
import { StatusBadge } from '../components/StatusBadge'
import type { Pedido } from '../types'

export function NotificacionTemplate({ pedido, volver }:{pedido:Pedido;volver:()=>void}) {
  const cantidad=Object.values(pedido.cantidades).reduce((a,b)=>a+b,0)
  return <><Header contexto={`Mis solicitudes • ${pedido.solicitante.nombre}`}/><main className="notification-page">
    <div className="check">✓</div><h1>¡Tu pedido está listo!</h1><p className="subtitle">Ya puedes pasar a la papelería a recoger los materiales solicitados.</p>
    <section className="card ready-card"><div className="card-heading"><h2>Pedido #{pedido.id}</h2><StatusBadge estado="Listo"/></div>
      {[['Solicitante',pedido.solicitante.nombre],['Sección',pedido.solicitante.seccion],['Teléfono notificado',pedido.solicitante.telefono],['Fecha de solicitud',pedido.fecha],['Materiales',`${cantidad} artículos`]].map(([a,b])=><div className="detail-row" key={a}><span>{a}</span><b>{b}</b></div>)}
      <div className="pickup"><b>Lugar de entrega: Papelería escolar</b><span>Horario: 8:00 a. m. – 2:00 p. m.</span></div>
    </section><button className="btn btn-primary understood" onClick={volver}>Entendido</button><small>Notificación enviada directamente al solicitante • El director no recibe este aviso.</small>
  </main></>
}
