import type { Producto } from '../types'

interface Props {
  cantidades: Record<number, number>
  cambiarCantidad: (id: number, cantidad: number) => void
  enviar: () => void
  seccion: string
  productos: Producto[]
}

export function OrderSummary({ cantidades, cambiarCantidad, enviar, seccion, productos }: Props) {
  const elegidos = productos.filter(p => cantidades[p.id] > 0)
  return <aside className="card resumen">
    <h2>Resumen del pedido</h2><p className="muted">{elegidos.length} materiales seleccionados</p>
    <div className="summary-items">{elegidos.length === 0 ? <p className="empty">Todavía no agregas materiales.</p> : elegidos.map(p =>
      <div className="summary-row" key={p.id}><span>{p.nombre}</span><div className="stepper">
        <button onClick={() => cambiarCantidad(p.id, cantidades[p.id] - 1)}>−</button><b>{cantidades[p.id]}</b><button onClick={() => cambiarCantidad(p.id, cantidades[p.id] + 1)}>+</button>
      </div></div>)}</div>
    <div className="notice">La solicitud será enviada al director de {seccion}.</div>
    <button className="btn btn-primary btn-block" disabled={!elegidos.length} onClick={enviar}>Enviar solicitud al director</button>
  </aside>
}
