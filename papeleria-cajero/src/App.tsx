import { useEffect, useRef, useState } from 'react'
import { productos as catalogoInicial } from './data/productos'
import { fechaLocal } from './components/Solicitudes'
import type { Producto, Solicitud } from './types'

type Venta = { id: string; fecha: string; materiales: { producto: string; cantidad: number; precio: number }[]; total: number; recibido: number; cambio: number }
type Entrega = { id: string; solicitante: string; correo?: string; autorizo: string; materiales: { producto: string; cantidad: number }[]; estado: 'Autorizada' | 'Listo para entregar' | 'Entregado' }
const entregasEjemplo: Entrega[] = [
  { id: 'SOL-247', solicitante: 'Coordinación Kínder', correo: 'kinder@example.com', autorizo: 'Laura Hernández', materiales: [{ producto: 'Pegamento en barra', cantidad: 12 }], estado: 'Autorizada' },
  { id: 'SOL-246', solicitante: 'Dirección Secundaria', correo: 'secundaria@example.com', autorizo: 'Laura Hernández', materiales: [{ producto: 'Hojas blancas carta', cantidad: 20 }], estado: 'Entregado' },
  { id: 'SOL-245', solicitante: 'Dirección Preparatoria', correo: 'preparatoria@example.com', autorizo: 'Laura Hernández', materiales: [{ producto: 'Cartulina de colores', cantidad: 9 }], estado: 'Entregado' },
  { id: 'SOL-244', solicitante: 'Maestra Ana López', correo: 'ana.lopez@example.com', autorizo: 'Laura Hernández', materiales: [{ producto: 'Hojas blancas carta', cantidad: 7 }], estado: 'Entregado' },
]
type Datos = { productos: Producto[]; solicitudes: Solicitud[]; ventas: Venta[]; entregas: Entrega[] }
const clave = 'papeleria-cajero-v1'
const dinero = (valor: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(valor)
function cargar(): Datos {
  try {
    const guardado = localStorage.getItem(clave)
    if (guardado) {
      const datos = JSON.parse(guardado)
      if (Array.isArray(datos.productos) && Array.isArray(datos.solicitudes) && Array.isArray(datos.ventas)) return { ...datos, entregas: Array.isArray(datos.entregas) ? datos.entregas : entregasEjemplo }
    }
  } catch { /* Recuperar catálogo si el almacenamiento no está disponible. */ }
  return { productos: catalogoInicial, solicitudes: [], ventas: [], entregas: entregasEjemplo }
}
export default function App() {
  const [datos, setDatos] = useState<Datos>(cargar)
  const [vista, setVista] = useState('Pedidos por entregar')
  const [busqueda, setBusqueda] = useState('')
  const [carrito, setCarrito] = useState<Record<number, number>>({})
  const [recibido, setRecibido] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [ticket, setTicket] = useState<Venta | null>(null)
  const [detalle, setDetalle] = useState<Entrega | null>(null)
  const dialogo = useRef<HTMLDialogElement>(null)
  useEffect(() => { let activo = true; const sincronizar = async () => { try { const r = await fetch('/api/solicitudes'); if (!r.ok) return; const pedidos = await r.json(); if (!activo) return; const autorizadas: Entrega[] = pedidos.filter((p: any) => ['Aprobado','Preparando','Listo'].includes(p.estado)).map((p: any) => ({ id:p.id, solicitante:p.solicitante.seccion, correo:p.solicitante.correo, autorizo:p.solicitante.nombre, materiales:Object.entries(p.cantidades).filter(([,n]) => Number(n)>0).map(([id,n]) => ({producto:catalogoInicial.find(x=>x.id===Number(id))?.nombre || `Producto ${id}`,cantidad:Number(n)})), estado:p.estado==='Listo'?'Entregado':p.estado==='Preparando'?'Listo para entregar':'Autorizada' })); setDatos(actual=>{ const guardadas=new Map(actual.entregas.map(e=>[e.id,e])); const entregas=autorizadas.map(e=>{const prev=guardadas.get(e.id);return prev && (prev.estado==='Listo para entregar'||prev.estado==='Entregado')?prev:e}); const nuevos={...actual,entregas}; try{localStorage.setItem(clave,JSON.stringify(nuevos))}catch{} return nuevos }) } catch {} }; sincronizar(); const timer=setInterval(sincronizar,2000); return()=>{activo=false;clearInterval(timer)} }, [])
  useEffect(() => {
    if (detalle && dialogo.current && !dialogo.current.open) dialogo.current.showModal()
    const anterior = document.body.style.overflow
    if (detalle) document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = anterior }
  }, [detalle])
  function guardar(nuevos: Datos) {
    try { localStorage.setItem(clave, JSON.stringify(nuevos)); setDatos(nuevos); return true }
    catch { setMensaje('No se pudo guardar. Revisa el espacio o los permisos del navegador e intenta de nuevo.'); return false }
  }
  async function avanzarEntrega(p: Entrega) {
    const estado = p.estado === 'Autorizada' ? 'Listo para entregar' : 'Entregado'
    if (!guardar({ ...datos, entregas: datos.entregas.map(fila => fila.id === p.id ? { ...fila, estado } : fila) })) return
    if (p.id.startsWith('PAP-')) {
      try { await fetch(`/api/solicitudes/${encodeURIComponent(p.id)}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ estado: estado === 'Listo para entregar' ? 'Preparando' : 'Listo' }) }) } catch {}
    }
    setMensaje(estado === 'Entregado' ? `Entrega de ${p.id} registrada.` : `${p.id} está listo. Avisa al solicitante por tu medio habitual.`)
  }
  const visibles = datos.productos.filter(p => `${p.nombre} ${p.descripcion}`.toLocaleLowerCase('es-MX').includes(busqueda.toLocaleLowerCase('es-MX')))
  const lineas = datos.productos.filter(p => carrito[p.id] > 0)
  const total = lineas.reduce((suma, p) => suma + Math.round(p.precio * 100) * carrito[p.id], 0) / 100
  const unidades = lineas.reduce((suma, p) => suma + carrito[p.id], 0)
  const pago = Number(recibido)
  const cambio = (Math.round(pago * 100) - Math.round(total * 100)) / 100
  const ventasHoy = datos.ventas.filter(v => v.fecha === fechaLocal())
  function cantidad(id: number, valor: number) { setCarrito(c => ({ ...c, [id]: Math.max(0, Math.min(999, valor)) })); setTicket(null) }
  function cobrar() {
    if (!lineas.length || !Number.isFinite(pago) || cambio < 0) return
    const venta: Venta = { id: `V-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, fecha: fechaLocal(), materiales: lineas.map(p => ({ producto: p.nombre, cantidad: carrito[p.id], precio: p.precio })), total, recibido: pago, cambio }
    if (guardar({ ...datos, ventas: [...datos.ventas, venta] })) { setTicket(venta); setCarrito({}); setRecibido(''); setMensaje('Venta registrada correctamente.') }
  }
  return <div className="cashier-app">
    {detalle && <dialog ref={dialogo} className="order-dialog" aria-labelledby="order-detail-title" onClose={() => setDetalle(null)} onClick={e => { if (e.target === e.currentTarget) { const rect = e.currentTarget.getBoundingClientRect(); if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) e.currentTarget.close() } }}>
      <div className="order-dialog-heading"><div><small>DETALLES DEL PEDIDO</small><h2 id="order-detail-title">Pedido {detalle.id}</h2></div><button className="dialog-close" autoFocus aria-label="Cerrar detalles" onClick={() => dialogo.current?.close()}>×</button></div>
      <dl className="order-details"><div><dt>Solicitante</dt><dd>{detalle.autorizo}</dd></div><div><dt>Autorizó</dt><dd>{detalle.solicitante}{detalle.correo && <small>{detalle.correo}</small>}</dd></div><div><dt>Estatus</dt><dd>{detalle.estado}</dd></div></dl>
      <div className="table"><table><thead><tr><th scope="col">MATERIAL</th><th scope="col">CANTIDAD</th></tr></thead><tbody>{detalle.materiales.map((m, i) => <tr key={i}><td>{m.producto}</td><td>{m.cantidad}</td></tr>)}</tbody><tfoot><tr><td><b>Total de unidades</b></td><td><b>{detalle.materiales.reduce((total, m) => total + m.cantidad, 0)}</b></td></tr></tfoot></table></div>
      <div className="order-dialog-footer"><button className="primary" onClick={() => dialogo.current?.close()}>Cerrar</button></div>
    </dialog>}

    <aside className="sidebar"><a className="brand" href="#" onClick={e => { e.preventDefault(); setVista('Pedidos por entregar'); setBusqueda('') }}><span>PAPELERÍA<strong>ESCOLAR</strong></span></a><nav aria-label="Navegación principal">{['Punto de venta', 'Pedidos por entregar', 'Ventas del día'].map(item => <button key={item} aria-current={vista === item ? 'page' : undefined} className={vista === item ? 'selected' : ''} onClick={() => { setVista(item); setBusqueda(''); setMensaje('') }}>{item}</button>)}</nav><div className="sidebar-footer"><div><b>CAJERO</b><small>Datos guardados en este navegador</small></div></div></aside>
    <div className="workspace"><main>
      <header className="page-header"><div><h1>{vista}</h1><p>{vista === 'Pedidos por entregar' ? 'Prepara el pedido, avisa al solicitante y registra la entrega.' : vista === 'Ventas del día' ? 'Consulta los cobros registrados hoy en tu caja.' : 'Selecciona los productos y registra el cobro de tu venta.'}</p><span className="role-badge">CAJERO</span></div></header>
      {mensaje && <div className="feedback" role="status">{mensaje}<button aria-label="Cerrar mensaje" onClick={() => setMensaje('')}>×</button></div>}
      {vista === 'Pedidos por entregar' && <>
        <div className="panel delivery-search"><input aria-label="Buscar pedidos" placeholder="Buscar por folio, material o solicitante…" value={busqueda} onChange={e => setBusqueda(e.target.value)} /></div>
        <div className="table panel delivery-table"><table><thead><tr><th scope="col">FOLIO</th><th scope="col">SOLICITANTE</th><th scope="col">AUTORIZÓ</th><th scope="col">DETALLES DEL PEDIDO</th><th scope="col">ESTATUS</th></tr></thead><tbody>{datos.entregas.filter(p => `${p.id} ${p.solicitante} ${p.materiales.map(m => m.producto).join(' ')}`.toLocaleLowerCase('es-MX').includes(busqueda.toLocaleLowerCase('es-MX'))).map(p => <tr key={p.id}><td><b>{p.id}</b></td><td>{p.autorizo}</td><td>{p.solicitante}<small>{p.correo}</small></td><td><div className="delivery-materials"><div className="delivery-material"><span>{p.materiales.length === 1 ? p.materiales[0].producto : `${p.materiales.length} materiales`}</span><button className="detail-trigger" aria-haspopup="dialog" aria-label={`Ver detalles del pedido ${p.id}`} onClick={() => setDetalle(p)}>Ver detalles</button></div></div></td><td><div className="delivery-status"><span className={`delivery-badge ${p.estado === 'Entregado' ? 'delivered' : p.estado === 'Autorizada' ? 'authorized' : 'ready'}`}>{p.estado}</span>{p.estado !== 'Entregado' && <button className="primary" onClick={() => avanzarEntrega(p)}>{p.estado === 'Autorizada' ? 'Listo para entregar' : 'Registrar entrega'}</button>}</div></td></tr>)}{!datos.entregas.some(p => `${p.id} ${p.solicitante} ${p.materiales.map(m => m.producto).join(' ')}`.toLocaleLowerCase('es-MX').includes(busqueda.toLocaleLowerCase('es-MX'))) && <tr><td colSpan={5} className="report-empty">No se encontraron pedidos.</td></tr>}</tbody></table></div>
      </>}
      {vista === 'Ventas del día' && <><div className="authorization-summary"><div className="panel"><small>Ventas registradas</small><b>{ventasHoy.length}</b></div><div className="panel"><small>Total vendido</small><b>{dinero(ventasHoy.reduce((s, v) => s + v.total, 0))}</b></div><div className="panel"><small>Fecha</small><b className="sales-date">{fechaLocal()}</b></div></div><div className="table panel"><table><thead><tr><th scope="col">FOLIO</th><th scope="col">PRODUCTOS</th><th scope="col">TOTAL</th><th scope="col">RECIBIDO</th><th scope="col">CAMBIO</th></tr></thead><tbody>{ventasHoy.slice().reverse().map(v => <tr key={v.id}><td><b>{v.id}</b></td><td>{v.materiales.map((m, i) => <div key={i}>{m.cantidad} × {m.producto}</div>)}</td><td>{dinero(v.total)}</td><td>{dinero(v.recibido)}</td><td>{dinero(v.cambio)}</td></tr>)}{!ventasHoy.length && <tr><td className="report-empty" colSpan={5}>Todavía no hay ventas registradas hoy.</td></tr>}</tbody></table></div></>}
      {vista === 'Punto de venta' && <><div className="authorization-summary"><div className="panel"><small>Ventas de hoy</small><b>{ventasHoy.length}</b></div><div className="panel"><small>Ingresos de hoy</small><b>{dinero(ventasHoy.reduce((s, v) => s + v.total, 0))}</b></div><div className="panel"><small>Productos disponibles</small><b>{datos.productos.length}</b></div></div><div className="sale-grid"><section><div className="section-heading"><h2>Catálogo de productos</h2><span>{visibles.length} productos</span></div><label className="search"><span aria-hidden="true">⌕</span><input aria-label="Buscar productos" placeholder="Buscar por nombre o descripción…" value={busqueda} onChange={e => setBusqueda(e.target.value)} /></label><div className="catalog-grid">{visibles.map(p => <button className="product-card" key={p.id} onClick={() => cantidad(p.id, (carrito[p.id] || 0) + 1)}><span className="product-icon" aria-hidden="true">▤</span><span className="product-name">{p.nombre}</span><small>{p.descripcion || 'Material de papelería'}</small><span className="product-bottom"><b>{dinero(p.precio)}</b><span className="add-icon">+</span></span></button>)}</div>{!visibles.length && <p className="empty-state">No se encontraron productos.</p>}</section><section className="panel checkout"><div className="section-heading"><h2>Venta actual</h2><span className="count">{unidades}</span></div>{!lineas.length && <div className="empty-cart"><span aria-hidden="true">▧</span><b>Tu venta comienza aquí</b><p>Selecciona productos del catálogo para agregarlos.</p></div>}{lineas.map(p => <div className="cart-line" key={p.id}><div><b>{p.nombre}</b><small>{dinero(p.precio)} por unidad</small><div className="quantity"><button aria-label={`Quitar una unidad de ${p.nombre}`} onClick={() => cantidad(p.id, carrito[p.id] - 1)}>−</button><span>{carrito[p.id]}</span><button aria-label={`Agregar una unidad de ${p.nombre}`} onClick={() => cantidad(p.id, carrito[p.id] + 1)}>+</button><button className="remove-item" onClick={() => cantidad(p.id, 0)}>Quitar</button></div></div><b>{dinero(p.precio * carrito[p.id])}</b></div>)}<div className="checkout-total"><span>Total MXN</span><b>{dinero(total)}</b></div><label>Efectivo recibido<input type="number" min="0" step="0.01" value={recibido} onChange={e => setRecibido(e.target.value)} placeholder="0.00" /></label><div className="change"><span>Cambio</span><b>{dinero(Math.max(0, cambio))}</b></div>{lineas.length > 0 && recibido !== '' && cambio < 0 && <p className="payment-error">Faltan {dinero(-cambio)} para completar el pago.</p>}<button className="primary full" disabled={!lineas.length || !recibido || !Number.isFinite(pago) || cambio < 0} onClick={cobrar}>Cobrar {dinero(total)}</button><small className="checkout-note">Pago en efectivo · Moneda nacional</small>{ticket && <div className="receipt"><h3>Comprobante {ticket.id}</h3>{ticket.materiales.map((m, i) => <p key={i}>{m.cantidad} × {m.producto}<b>{dinero(m.cantidad * m.precio)}</b></p>)}<p>Total <b>{dinero(ticket.total)}</b></p><p>Recibido <b>{dinero(ticket.recibido)}</b></p><p>Cambio <b>{dinero(ticket.cambio)}</b></p></div>}</section></div></>}
      <footer className="workspace-footer">Papelería · Panel de caja<span>Los registros se conservan en este dispositivo.</span></footer>
    </main></div>
  </div>
}
