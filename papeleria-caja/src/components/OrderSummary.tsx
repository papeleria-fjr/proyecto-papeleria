import { productos } from '../data/productos'

interface Props {
  cantidades: Record<number, number>
  cambiarCantidad: (id: number, cantidad: number) => void
  enviar: () => void
  seccion: string
}

export function OrderSummary({ cantidades, cambiarCantidad, enviar, seccion }: Props) {
  const elegidos = productos.filter(p => cantidades[p.id] > 0)
  const total = elegidos.reduce((s, p) => s + p.precio * cantidades[p.id], 0)
  return <aside className="card resumen">
    <h2>Resumen del pedido</h2><p className="muted">{elegidos.length} materiales seleccionados</p>
    <div className="summary-items">{elegidos.length === 0 ? <p className="empty">Todavía no agregas materiales.</p> : elegidos.map(p =>
      <div className="summary-row" key={p.id}><span>{p.nombre}</span><div className="stepper">
        <button onClick={() => cambiarCantidad(p.id, cantidades[p.id] - 1)}>−</button><b>{cantidades[p.id]}</b><button onClick={() => cambiarCantidad(p.id, cantidades[p.id] + 1)}>+</button>
      </div></div>)}</div>
    <div className="total"><span>Total estimado</span><strong>${total.toFixed(2)}</strong></div>
    <div className="notice">La solicitud será enviada al director de {seccion}.</div>
    <button className="btn btn-primary btn-block" disabled={!elegidos.length} onClick={enviar}>Enviar solicitud al director</button>
  </aside>
}
