import { useMemo, useState } from 'react'
import type { Producto } from '../types'

interface Props {
  cantidades: Record<number, number>
  cambiarCantidad: (id: number, cantidad: number) => void
  productos: Producto[]
}

export function ProductCatalog({ cantidades, cambiarCantidad, productos }: Props) {
  const [busqueda, setBusqueda] = useState('')
  const filtrados = useMemo(() => productos.filter(p => p.nombre.toLowerCase().includes(busqueda.toLowerCase())), [busqueda])

  return <section className="card catalogo" aria-labelledby="paper-products-title">
    <div className="maintenance-card-heading"><span className="maintenance-step">2</span><div><h2 id="paper-products-title">Elige los materiales</h2><p>Busca los productos y agrega las cantidades que necesitas.</p></div></div>
    <label className="paper-search-label">Buscar material<input className="control" type="search" aria-label="Buscar producto" placeholder="Escribe el nombre del producto" value={busqueda} onChange={e => setBusqueda(e.target.value)} /></label>
    <div className="product-list">
      {filtrados.length === 0 ? <p className="paper-no-products">No encontramos materiales con ese nombre.</p> : filtrados.map(producto => <article className="product" key={producto.id}>
        <div><strong>{producto.nombre}</strong></div>
        <div className="product-action">
          <button className="btn btn-soft" disabled={producto.stock <= (cantidades[producto.id] || 0)} onClick={() => cambiarCantidad(producto.id, (cantidades[producto.id] || 0) + 1)}>{producto.stock <= 0 ? 'Sin existencia' : (cantidades[producto.id] || 0) >= producto.stock ? 'Máximo disponible' : '+ Agregar'}</button>
        </div>
      </article>)}
    </div>
  </section>
}
