import { Header } from '../components/Header'
import { ProductCatalog } from '../components/ProductCatalog'
import { OrderSummary } from '../components/OrderSummary'
import type { Pedido, Seccion, Solicitante } from '../types'

interface Props { pedido: Pedido; actualizarSolicitante: (s: Solicitante) => void; cambiarCantidad: (id:number,cantidad:number)=>void; enviar:()=>void }

export function SolicitanteTemplate({ pedido, actualizarSolicitante, cambiarCantidad, enviar }: Props) {
  const s = pedido.solicitante
  return <><Header contexto="Encargado de sección • Nueva solicitud" />
    <main className="page"><h1>Solicitud semanal de papelería</h1><p className="subtitle">Completa tus datos, selecciona los materiales y envía la solicitud a tu director.</p>
      <section className="card registration"><label>Nombre completo<input className="control" value={s.nombre} onChange={e=>actualizarSolicitante({...s,nombre:e.target.value})}/></label>
        <label>Número de teléfono<input className="control" value={s.telefono} onChange={e=>actualizarSolicitante({...s,telefono:e.target.value})}/></label>
        <label>Sección<select className="control" value={s.seccion} onChange={e=>actualizarSolicitante({...s,seccion:e.target.value as Seccion})}><option>Kínder</option><option>Primaria</option><option>Secundaria</option><option>Preparatoria</option></select></label>
      </section>
      <div className="request-grid"><ProductCatalog cantidades={pedido.cantidades} cambiarCantidad={cambiarCantidad}/><OrderSummary cantidades={pedido.cantidades} cambiarCantidad={cambiarCantidad} enviar={enviar} seccion={s.seccion}/></div>
    </main></>
}
