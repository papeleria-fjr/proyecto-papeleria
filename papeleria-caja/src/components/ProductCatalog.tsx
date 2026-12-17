import { useMemo, useState } from 'react'
import { productos } from '../data/productos'

interface Props {
  cantidades: Record<number, number>
  cambiarCantidad: (id: number, cantidad: number) => void
}

export function ProductCatalog({ cantidades, cambiarCantidad }: Props) {
  const [busqueda, setBusqueda] = useState('')
  const filtrados = useMemo(() => productos.filter(p => p.nombre.toLowerCase().includes(busqueda.toLowerCase())), [busqueda])

  return <section className="card catalogo">
    <h2>Catálogo de papelería</h2><p className="muted">Busca y agrega la cantidad necesaria.</p>
    <input className="control" placeholder="Buscar material..." value={busqueda} onChange={e => setBusqueda(e.target.value)} />
    <div className="product-list">
      {filtrados.map(producto => <article className="product" key={producto.id}>
        <div><strong>{producto.nombre}</strong><small>{producto.descripcion}</small></div>
        <div className="product-action"><b>${producto.precio.toFixed(2)}</b>
          <button className="btn btn-soft" onClick={() => cambiarCantidad(producto.id, (cantidades[producto.id] || 0) + 1)}>+ Agregar</button>
        </div>
      </article>)}
    </div>
  </section>
}
