import { ProductCatalog } from '../components/ProductCatalog'
import { OrderSummary } from '../components/OrderSummary'
import type { Pedido, Seccion, Solicitante } from '../types'
import type { Producto } from '../types'

interface Props { pedido: Pedido; productos: Producto[]; catalogoCargando: boolean; catalogoError: string; actualizarSolicitante: (s: Solicitante) => void; cambiarCantidad: (id:number,cantidad:number)=>void; enviar:()=>void }

export function SolicitanteTemplate({ pedido, productos, catalogoCargando, catalogoError, actualizarSolicitante, cambiarCantidad, enviar }: Props) {
  const s = pedido.solicitante
  return <main className="page maintenance-page paper-request-page">
    <header className="maintenance-intro">
      <span className="maintenance-eyebrow">SOLICITUD DE MATERIALES</span>
      <h1>Solicitud de papelería</h1>
      <p>Completa tus datos, agrega los materiales y envía el pedido para autorización.</p>
    </header>
      <section className="card maintenance-card paper-requester-card" aria-labelledby="paper-requester-title">
        <div className="maintenance-card-heading"><span className="maintenance-step">1</span><div><h2 id="paper-requester-title">Datos de quien solicita</h2><p>Elige la sección donde se utilizarán los materiales.</p></div></div>
        <div className="maintenance-fields paper-requester-fields">
          <label>Nombre completo<input className="control" autoComplete="name" value={s.nombre} onChange={e=>actualizarSolicitante({...s,nombre:e.target.value})}/></label>
          <label>Correo electrónico<input className="control" type="email" autoComplete="email" value={s.correo} onChange={e=>actualizarSolicitante({...s,correo :e.target.value})}/></label>
          <label>Sección<select className="control" value={s.seccion} onChange={e=>actualizarSolicitante({...s,seccion:e.target.value as Seccion})}><option>Kínder</option><option>Primaria</option><option>Secundaria</option><option>Preparatoria</option><option>Administrativo</option></select></label>
        </div>
      </section>
      {catalogoCargando&&<p role="status">Cargando el catálogo desde la base de datos…</p>}
      {catalogoError&&<p role="alert">{catalogoError}. Ejecuta la migración `202611100001_catalogo_solicitudes.sql` en Supabase si aún no lo has hecho.</p>}
      {!catalogoCargando&&!catalogoError&&productos.length===0&&<p role="status">No hay productos marcados como visibles para solicitudes.</p>}
      <section className="paper-products-section" aria-labelledby="paper-products-title">
        <div className="request-grid"><ProductCatalog productos={productos} cantidades={pedido.cantidades} cambiarCantidad={cambiarCantidad}/><OrderSummary productos={productos} cantidades={pedido.cantidades} cambiarCantidad={cambiarCantidad} enviar={enviar} seccion={s.seccion}/></div>
      </section>
    </main>
}
