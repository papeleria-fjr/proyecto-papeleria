import { useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, supabaseConfigError } from './lib/supabase'
import logoColegio from './assets/logo-colegio.png'
import { fechaLocal } from './components/Solicitudes'
import type { Producto, Solicitud } from './types'

type Venta = { id: string; fecha: string; persona: string; materiales: { producto: string; cantidad: number; precio: number }[]; total: number; recibido: number; cambio: number }
type Entrega = { id: string; folio:string; solicitante: string; correo?: string; autorizo: string; materiales: { producto: string; cantidad: number }[]; estado: 'Autorizada' | 'Preparando' | 'Listo para entregar' | 'Entregado' }
type Datos = { productos: Producto[]; solicitudes: Solicitud[]; ventas: Venta[]; entregas: Entrega[] }
type IconoCaja = 'venta' | 'pedidos' | 'historial' | 'reportes'

function IconoNavegacionCaja({ nombre }: { nombre: IconoCaja }) {
  const props = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const }
  if (nombre === 'venta') return <svg {...props}><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.4L22 8H6"/><circle cx="10" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/></svg>
  if (nombre === 'pedidos') return <svg {...props}><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4.5 7.8 7.5 4.4 7.5-4.4M12 12.2V21M9 4.7l8 4.6v4"/></svg>
  if (nombre === 'historial') return <svg {...props}><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>
  return <svg {...props}><path d="M4 20V11h4v9M10 20V5h4v15M16 20v-8h4v8"/></svg>
}

const dinero = (valor: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(valor)
async function enviarAvisoPedidoListo(pedido: Entrega) {
  const { VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, VITE_EMAILJS_PUBLIC_KEY } = import.meta.env
  if (!VITE_EMAILJS_SERVICE_ID || !VITE_EMAILJS_TEMPLATE_ID || !VITE_EMAILJS_PUBLIC_KEY) {
    throw new Error('Falta configurar EmailJS en el archivo .env.local principal.')
  }
  if (!pedido.correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pedido.correo.trim())) {
    throw new Error('La solicitud no tiene un correo válido para enviar el aviso.')
  }
  const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: VITE_EMAILJS_SERVICE_ID,
      template_id: VITE_EMAILJS_TEMPLATE_ID,
      user_id: VITE_EMAILJS_PUBLIC_KEY,
      template_params: {
        to_email: pedido.correo.trim(),
        to_name: pedido.solicitante,
        folio: pedido.folio,
        materiales: pedido.materiales.map(item => `${item.cantidad} × ${item.producto}`).join('\n'),
        mensaje: 'Tu pedido de papelería ya está listo para recoger.',
      },
    }),
  })
  if (!response.ok) {
    const detalle = await response.text()
    throw new Error(detalle || 'EmailJS rechazó el envío. Revisa el servicio y la plantilla.')
  }
}
export default function App() {
  const [sesion,setSesion]=useState(false)
  const [cargandoAuth,setCargandoAuth]=useState(true)
  const [errorAuth,setErrorAuth]=useState('')
  const [correo,setCorreo]=useState('')
  const [contrasena,setContrasena]=useState('')
  const [mostrarContrasena,setMostrarContrasena]=useState(false)
  const [iniciando,setIniciando]=useState(false)
  const [datos, setDatos] = useState<Datos>({productos:[],solicitudes:[],ventas:[],entregas:[]})
  const [vista, setVista] = useState('Pedidos por entregar')
  const [busqueda, setBusqueda] = useState('')
  const [filtroCatalogo, setFiltroCatalogo] = useState<'disponibles' | 'todos' | 'agotados' | 'sin_precio'>('disponibles')
  const [carrito, setCarrito] = useState<Record<number, number>>({})
  const [recibido, setRecibido] = useState('')
  const [tipoComprador, setTipoComprador] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [avisoEnviando, setAvisoEnviando] = useState<string | null>(null)
  const [ticket, setTicket] = useState<Venta | null>(null)
  const [mesReporte, setMesReporte] = useState(() => fechaLocal().slice(0, 7))
  const [detalle, setDetalle] = useState<Entrega | null>(null)
  const dialogo = useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    if(!supabase){setCargandoAuth(false);return}
    let activo=true
    const validar=async(session:Session|null)=>{if(!session){if(activo){setSesion(false);setCargandoAuth(false)}return}const {data,error}=await supabase.from('profiles').select('role,activo').eq('user_id',session.user.id).maybeSingle();if(!activo)return;if(error||!data||!data.activo||!['cashier','admin'].includes(data.role)){setSesion(false);setCargandoAuth(false);setErrorAuth('Esta cuenta no tiene acceso al panel de caja.');await supabase.auth.signOut();return}setSesion(true);setCargandoAuth(false);setErrorAuth('')}
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{window.setTimeout(()=>void validar(session),0)})
    void supabase.auth.getSession().then(({data})=>validar(data.session))
    return()=>{activo=false;subscription.unsubscribe()}
  },[])
  useEffect(()=>{
    if(!supabase||!sesion)return
    let activo=true
    const cargarProductos=async()=>{const {data,error}=await supabase.from('productos').select('id,sku,nombre,descripcion,categoria,precio_venta,existencia,activo,archivado').eq('archivado',false).order('nombre');if(!activo)return;if(error){setMensaje(`No se pudo cargar el catálogo de Supabase: ${error.message}`);return}if(data){const productos:Producto[]=data.map((p:any)=>({id:Number(p.id),sku:p.sku||'',nombre:p.nombre,descripcion:p.descripcion,categoria:p.categoria||'Papelería',precio:Number(p.precio_venta),stock:Number(p.existencia),activo:Boolean(p.activo)}));setDatos(actual=>({...actual,productos}))}}
    const cargarPedidos=async()=>{const {data,error}=await supabase.from('solicitudes').select('id,folio,solicitante_nombre,solicitante_correo,seccion,materiales,estado').eq('tipo','papeleria').in('estado',['Aprobado','Preparando','Listo','Entregado']).order('creado_en',{ascending:false});if(!activo)return;if(error){setMensaje(`No se pudieron cargar los pedidos: ${error.message}`);return}const entregas:Entrega[]=(data||[]).map((p:any)=>({id:p.id,folio:p.folio,solicitante:p.solicitante_nombre,correo:p.solicitante_correo,autorizo:p.seccion,materiales:Array.isArray(p.materiales)?p.materiales.map((m:any)=>({producto:m.producto,cantidad:Number(m.cantidad)})):[],estado:p.estado==='Aprobado'?'Autorizada':p.estado==='Preparando'?'Preparando':p.estado==='Listo'?'Listo para entregar':'Entregado'}));setDatos(actual=>({...actual,entregas}))}
    void cargarProductos();void cargarPedidos()
    const channel=supabase.channel('cajero-productos').on('postgres_changes',{event:'*',schema:'public',table:'productos'},()=>void cargarProductos()).subscribe()
    const requests=supabase.channel('cajero-solicitudes').on('postgres_changes',{event:'*',schema:'public',table:'solicitudes'},()=>void cargarPedidos()).subscribe()
    const timer=window.setInterval(()=>{void cargarProductos();void cargarPedidos()},30000)
    return()=>{activo=false;window.clearInterval(timer);void supabase.removeChannel(channel);void supabase.removeChannel(requests)}
  },[sesion])
  useEffect(()=>{
    if(!supabase||!sesion)return
    let activo=true
    const cargar=async()=>{const filas:any[]=[];let desde=0;while(activo){const {data,error}=await supabase.from('ventas').select('id,folio,persona,total,recibido,cambio,creado_en,venta_items(nombre_producto,cantidad,precio_unitario)').order('creado_en',{ascending:false}).range(desde,desde+499);if(!activo)return;if(error){setMensaje(`No se pudieron cargar las ventas: ${error.message}`);return}const pagina=data||[];filas.push(...pagina);if(pagina.length<500)break;desde+=500}if(!activo)return;const ventas:Venta[]=filas.map((v:any)=>{const d=new Date(v.creado_en);const fecha=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Monterrey',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);return{id:v.folio,fecha,persona:v.persona||'Venta general',materiales:(v.venta_items||[]).map((m:any)=>({producto:m.nombre_producto,cantidad:Number(m.cantidad),precio:Number(m.precio_unitario)})),total:Number(v.total),recibido:Number(v.recibido),cambio:Number(v.cambio)}});setDatos(actual=>({...actual,ventas}))}
    void cargar();const channel=supabase.channel('cajero-ventas').on('postgres_changes',{event:'*',schema:'public',table:'ventas'},()=>void cargar()).subscribe();return()=>{activo=false;void supabase.removeChannel(channel)}
  },[sesion])
  useEffect(() => {
    if (detalle && dialogo.current && !dialogo.current.open) dialogo.current.showModal()
    const anterior = document.body.style.overflow
    if (detalle) document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = anterior }
  }, [detalle])
  async function avanzarEntrega(p: Entrega) {
    if(!supabase)return
    if (avisoEnviando === p.id) return
    const next:Record<Entrega['estado'],string>={Autorizada:'Preparando',Preparando:'Listo', 'Listo para entregar':'Entregado',Entregado:'Entregado'}
    const {error}=await supabase.rpc('cambiar_estado_solicitud',{p_solicitud_id:p.id,p_estado_nuevo:next[p.estado]})
    if(error){setMensaje(`No se pudo actualizar ${p.folio}: ${error.message}`);return}
    if (p.estado === 'Preparando') {
      setAvisoEnviando(p.id)
      try {
        await enviarAvisoPedidoListo(p)
        setMensaje(`${p.folio} está listo para entregar. Se envió el aviso a ${p.correo}.`)
      } catch (error) {
        setMensaje(`${p.folio} ya está listo, pero no se pudo enviar el correo. ${error instanceof Error ? error.message : 'Intenta reenviar el aviso.'}`)
      } finally {
        setAvisoEnviando(null)
      }
      return
    }
    setMensaje(p.estado==='Listo para entregar'?`Entrega de ${p.folio} registrada.`:`${p.folio}: preparación iniciada.`)
  }
  async function reenviarAvisoPedido(p: Entrega) {
    if (avisoEnviando) return
    setAvisoEnviando(p.id)
    try {
      await enviarAvisoPedidoListo(p)
      setMensaje(`Se envió nuevamente el aviso de ${p.folio} a ${p.correo}.`)
    } catch (error) {
      setMensaje(`No se pudo enviar el aviso de ${p.folio}. ${error instanceof Error ? error.message : 'Intenta de nuevo.'}`)
    } finally {
      setAvisoEnviando(null)
    }
  }
  const visibles = datos.productos.filter(p => {
    if ((p.categoria || 'Papelería') !== 'Papelería') return false
    const texto = `${p.nombre} ${p.descripcion} ${p.sku || ''}`.toLocaleLowerCase('es-MX')
    if (!texto.includes(busqueda.toLocaleLowerCase('es-MX'))) return false
    if (filtroCatalogo === 'disponibles') return p.stock > 0
    return p.stock <= 0
  })
  const entregasVisibles = datos.entregas.filter(p => (vista === 'Historial de entregas' ? p.estado === 'Entregado' : p.estado !== 'Entregado') && `${p.solicitante} ${p.materiales.map(m => m.producto).join(' ')}`.toLocaleLowerCase('es-MX').includes(busqueda.toLocaleLowerCase('es-MX')))
  const lineas = datos.productos.filter(p => p.activo && carrito[p.id] > 0)
  const total = lineas.reduce((suma, p) => suma + Math.round(p.precio * 100) * carrito[p.id], 0) / 100
  const unidades = lineas.reduce((suma, p) => suma + carrito[p.id], 0)
  const pago = Number(recibido)
  const cambio = (Math.round(pago * 100) - Math.round(total * 100)) / 100
  const ventasHoy = datos.ventas.filter(v => v.fecha === fechaLocal())
  const ventasMes = datos.ventas.filter(v => v.fecha.slice(0, 7) === mesReporte)
  const unidadesMes = ventasMes.reduce((totalUnidades, venta) => totalUnidades + venta.materiales.reduce((suma, material) => suma + material.cantidad, 0), 0)
  const nombreMesReporte = /^\d{4}-\d{2}$/.test(mesReporte) ? new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' }).format(new Date(Number(mesReporte.slice(0, 4)), Number(mesReporte.slice(5)) - 1, 1)) : ''
  function cantidad(id: number, valor: number) { const producto=datos.productos.find(p=>p.id===id);if(!producto?.activo)return;setCarrito(c => ({ ...c, [id]: Math.max(0, Math.min(producto.stock, valor)) })); setTicket(null) }
  async function cobrar() {
    if (!lineas.length || !Number.isFinite(pago) || cambio < 0) return
    if(!supabase){setMensaje('No hay conexión con Supabase.');return}
    if (!tipoComprador) { setMensaje('Selecciona Venta General, Alumno o Maestro.'); return }
    const {data,error}=await supabase.rpc('registrar_venta',{p_items:lineas.map(p=>({producto_id:p.id,cantidad:carrito[p.id]})),p_recibido:pago,p_persona:tipoComprador})
    if(error){setMensaje(`No se pudo cobrar: ${error.message}`);return}
    const row=(Array.isArray(data)?data[0]:data) as any
    if(!row?.id){setMensaje('Supabase no devolvió el folio de la venta.');return}
    const venta:Venta={id:row.folio,fecha:fechaLocal(),persona:tipoComprador,materiales:lineas.map(p=>({producto:p.nombre,cantidad:carrito[p.id],precio:p.precio})),total:Number(row.total),recibido:Number(row.recibido),cambio:Number(row.cambio)}
    setTicket(venta);setCarrito({});setRecibido('');setTipoComprador('');setMensaje(`Venta ${venta.id} registrada correctamente.`)
  }
  if(cargandoAuth)return <main className="auth-screen"><section className="auth-card" aria-live="polite"><div className="auth-brand"><img src={logoColegio} alt="Félix, Educación Bilingüe y Católica"/><span>PAPELERÍA - COLEGIO FÉLIX DE JESÚS ROUGIER</span></div><span className="auth-kicker">PANEL DE CAJA</span><h1 className="auth-title">Bienvenido</h1><p className="auth-description">Verificando tu acceso…</p></section></main>
  if(!sesion)return <main className="auth-screen"><form className="auth-card" onSubmit={async e=>{e.preventDefault();if(!supabase){setErrorAuth('Falta configurar Supabase en .env.local.');return}setIniciando(true);setErrorAuth('');const {error}=await supabase.auth.signInWithPassword({email:correo.trim(),password:contrasena});if(error)setErrorAuth('Correo o contraseña incorrectos, o cuenta no autorizada.');setIniciando(false)}}>
    <div className="auth-brand"><img src={logoColegio} alt="Félix, Educación Bilingüe y Católica"/><span>PAPELERÍA - COLEGIO FÉLIX DE JESÚS ROUGIER</span></div>
    <span className="auth-kicker">PANEL DE CAJA</span><h1 className="auth-title">Bienvenido</h1>
    <p className="auth-description">Inicia sesión para registrar ventas y preparar pedidos.</p>
    <label className="auth-field">Correo electrónico<input className="auth-input" type="email" value={correo} onChange={e=>setCorreo(e.target.value)} autoComplete="username" required/></label>
    <label className="auth-field">Contraseña<span className="password-field"><input id="cashier-login-password" className="auth-input" type={mostrarContrasena?'text':'password'} value={contrasena} onChange={e=>setContrasena(e.target.value)} autoComplete="current-password" required/><button className="password-toggle" type="button" aria-controls="cashier-login-password" aria-pressed={mostrarContrasena} onClick={()=>setMostrarContrasena(actual=>!actual)}>{mostrarContrasena?'Ocultar':'Mostrar'}</button></span></label>
    {errorAuth&&!supabaseConfigError&&<p className="auth-error" role="alert">{errorAuth}</p>}{supabaseConfigError&&<p className="auth-error" role="alert">No se detectaron las variables de Supabase en el .env.local principal. Detén y vuelve a iniciar el servidor de Caja.</p>}
    <button className="auth-submit" disabled={iniciando||!supabase}>{iniciando?'Iniciando sesión…':'Iniciar sesión'}</button>
    <small className="auth-footer">Acceso exclusivo para personal autorizado.</small>
  </form></main>
  return <div className="cashier-app">
    {detalle && <dialog ref={dialogo} className="order-dialog" aria-labelledby="order-detail-title" onClose={() => setDetalle(null)} onClick={e => { if (e.target === e.currentTarget) { const rect = e.currentTarget.getBoundingClientRect(); if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) e.currentTarget.close() } }}>
      <div className="order-dialog-heading"><div><small>DETALLES DEL PEDIDO</small><h2 id="order-detail-title">Materiales solicitados</h2></div><button className="dialog-close" autoFocus aria-label="Cerrar detalles" onClick={() => dialogo.current?.close()}>×</button></div>
      <dl className="order-details"><div><dt>Solicitante</dt><dd>{detalle.solicitante}{detalle.correo&&<small>{detalle.correo}</small>}</dd></div><div><dt>Sección</dt><dd>{detalle.autorizo}</dd></div><div><dt>Estatus</dt><dd>{detalle.estado}</dd></div></dl>
      <div className="table"><table><thead><tr><th scope="col">MATERIAL</th><th scope="col">CANTIDAD</th></tr></thead><tbody>{detalle.materiales.map((m, i) => <tr key={i}><td>{m.producto}</td><td>{m.cantidad}</td></tr>)}</tbody><tfoot><tr><td><b>Total de unidades</b></td><td><b>{detalle.materiales.reduce((total, m) => total + m.cantidad, 0)}</b></td></tr></tfoot></table></div>
      <div className="order-dialog-footer"><button className="primary" onClick={() => dialogo.current?.close()}>Cerrar</button></div>
    </dialog>}

    <aside className="sidebar">
      <a className="brand" href="#" aria-label="Papelería escolar, inicio" onClick={e => { e.preventDefault(); setVista('Pedidos por entregar'); setBusqueda('') }}><img className="brand-logo" src={logoColegio} alt="Colegio Félix de Jesús Rougier" /></a>
      <nav className="cashier-navigation" aria-label="Navegación principal">
        <div className="cashier-nav-group"><span className="cashier-nav-heading">Operaciones</span>
          {([['Punto de venta', 'venta'], ['Pedidos por entregar', 'pedidos'], ['Historial de entregas', 'historial']] as [string, IconoCaja][]).map(([item, icono]) => <button type="button" key={item} aria-current={vista === item ? 'page' : undefined} className={vista === item ? 'selected' : ''} onClick={() => { setVista(item); setBusqueda(''); setMensaje('') }}><IconoNavegacionCaja nombre={icono}/><span>{item}</span></button>)}
        </div>
        <div className="cashier-nav-group"><span className="cashier-nav-heading">Reportes</span>
          <button type="button" aria-current={vista === 'Ventas del día' ? 'page' : undefined} className={vista === 'Ventas del día' ? 'selected' : ''} onClick={() => { setVista('Ventas del día'); setBusqueda(''); setMensaje('') }}><IconoNavegacionCaja nombre="reportes"/><span>Ventas</span></button>
        </div>
      </nav>
      <div className="sidebar-footer"><div className="cashier-identity"><span className="cashier-identity-icon" aria-hidden="true">♙</span><span><b>Cajero</b><small>Personal de papelería</small></span></div><button className="cashier-signout" onClick={()=>void supabase?.auth.signOut()}>Cerrar sesión</button></div>
    </aside>
    <div className="workspace"><main>
      {vista !== 'Pedidos por entregar' && vista !== 'Historial de entregas' && <header className="page-header"><div><h1>{vista}</h1></div></header>}
      {mensaje && <div className="feedback" role="status">{mensaje}<button aria-label="Cerrar mensaje" onClick={() => setMensaje('')}>×</button></div>}
      {(vista === 'Pedidos por entregar' || vista === 'Historial de entregas') && <section className="orders-panel" aria-labelledby="orders-panel-title">
        <div className="orders-panel-heading"><div><h2 id="orders-panel-title">{vista}</h2><p>{vista === 'Historial de entregas' ? 'Consulta las entregas registradas.' : 'Administra los pedidos autorizados.'}</p></div><label className="orders-search"><span aria-hidden="true">⌕</span><input aria-label="Buscar pedidos" placeholder="Buscar por persona o material…" value={busqueda} onChange={e => setBusqueda(e.target.value)} /></label></div>
        <div className="table delivery-table"><table><thead><tr><th scope="col">SOLICITANTE</th><th scope="col">SECCIÓN</th><th scope="col">MATERIALES</th><th scope="col">ESTADO</th><th scope="col">ACCIONES</th></tr></thead><tbody>{entregasVisibles.map(p => <tr key={p.id}><td data-label="Solicitante"><span className="requester-cell"><span className="requester-avatar" aria-hidden="true">{p.solicitante.trim().charAt(0).toLocaleUpperCase('es-MX')}</span><b>{p.solicitante}</b></span></td><td data-label="Sección">{p.autorizo}</td><td data-label="Materiales">{p.materiales.length} {p.materiales.length === 1 ? 'producto' : 'productos'}</td><td data-label="Estado"><span className={`delivery-badge ${p.estado === 'Entregado' ? 'delivered' : p.estado === 'Preparando' ? 'preparing' : 'ready'}`}><span aria-hidden="true">●</span>{p.estado}</span></td><td data-label="Acciones"><div className="order-actions">{p.estado !== 'Entregado' && <button className="primary order-action-main" disabled={avisoEnviando === p.id} onClick={() => void avanzarEntrega(p)}>{p.estado === 'Autorizada' ? 'Iniciar preparación' : p.estado === 'Preparando' ? 'Marcar listo' : 'Registrar entrega'}</button>}<button className="order-icon-button" aria-haspopup="dialog" aria-label={`Ver detalles del pedido de ${p.solicitante}`} title="Ver detalles" onClick={() => setDetalle(p)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="3"/></svg></button>{p.estado === 'Listo para entregar' && <button className="order-icon-button notify" disabled={avisoEnviando !== null} aria-label={avisoEnviando === p.id ? 'Enviando aviso al solicitante' : 'Reenviar aviso al solicitante'} title="Reenviar aviso" onClick={() => void reenviarAvisoPedido(p)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg></button>}</div></td></tr>)}{!entregasVisibles.length && <tr><td colSpan={5} className="report-empty">{vista === 'Historial de entregas' ? 'Todavía no hay pedidos entregados.' : 'No se encontraron pedidos por entregar.'}</td></tr>}</tbody></table></div>
      </section>}
      {vista === 'Ventas del día' && <section className="monthly-sales">
        <header className="monthly-sales-heading"><div><h2>Reporte de ventas</h2><p>{nombreMesReporte ? `Resumen de ventas de ${nombreMesReporte}.` : 'Selecciona un mes para consultar las ventas.'}</p></div><label className="sales-month">Mes del reporte<input type="month" value={mesReporte} onChange={e => setMesReporte(e.target.value)} /></label></header>
        <div className="authorization-summary monthly-sales-summary"><div className="panel"><small>Ventas del mes</small><b>{ventasMes.length}</b></div><div className="panel"><small>Total vendido</small><b>{dinero(ventasMes.reduce((suma, venta) => suma + venta.total, 0))}</b></div><div className="panel"><small>Unidades vendidas</small><b>{unidadesMes}</b></div><div className="panel"><small>Ventas de hoy</small><b>{ventasHoy.length}</b></div></div>
        <div className="table panel monthly-sales-table"><table><thead><tr><th scope="col">FECHA</th><th scope="col">FOLIO</th><th scope="col">COMPRADOR</th><th scope="col">PRODUCTOS</th><th scope="col">TOTAL</th><th scope="col">RECIBIDO</th><th scope="col">CAMBIO</th></tr></thead><tbody>{ventasMes.map(v => <tr key={v.id}><td>{v.fecha}</td><td><b>{v.id}</b></td><td>{v.persona}</td><td>{v.materiales.map((m, i) => <div key={i}>{m.cantidad} × {m.producto}</div>)}</td><td>{dinero(v.total)}</td><td>{dinero(v.recibido)}</td><td>{dinero(v.cambio)}</td></tr>)}{!ventasMes.length && <tr><td className="report-empty" colSpan={7}>No hay ventas registradas en este mes.</td></tr>}</tbody></table></div>
      </section>}
      {vista === 'Punto de venta' && <><div className="sale-grid"><section className="catalog-section"><div className="section-heading"><h2>Catálogo de productos</h2><span>{visibles.length} productos</span></div><label className="search"><span aria-hidden="true">⌕</span><input aria-label="Buscar productos" placeholder="Buscar por nombre o código…" value={busqueda} onChange={e => setBusqueda(e.target.value)} /></label><div className="catalog-filters" role="group" aria-label="Filtrar productos">{([{id:'disponibles',label:'Disponible'},{id:'agotados',label:'Agotado'}] as const).map(filtro=><button key={filtro.id} type="button" className={filtroCatalogo===filtro.id?'active':''} aria-pressed={filtroCatalogo===filtro.id} onClick={()=>setFiltroCatalogo(filtro.id)}>{filtro.label}</button>)}</div><div className="catalog-grid">{visibles.map(p => <button className={`product-card ${p.activo ? '' : 'product-card-inactive'}`} key={p.id} disabled={!p.activo||p.stock<=0||p.precio<=0} onClick={() => cantidad(p.id, (carrito[p.id] || 0) + 1)}><span className="product-icon" aria-hidden="true">▤</span><span className="product-name">{p.nombre}</span><small className="product-stock">Stock: {p.stock}</small>{(!p.activo||p.precio<=0) && <small className="product-note">{p.precio > 0 ? 'Inactivo para venta' : 'Precio pendiente'}</small>}<span className="product-bottom"><b>{p.precio > 0 ? dinero(p.precio) : 'Sin precio'}</b><span className="add-icon" aria-hidden="true">{p.activo&&p.stock>0&&p.precio>0 ? '+' : '—'}</span></span></button>)}</div>{!visibles.length && <p className="empty-state">No hay productos en este filtro.</p>}</section><section className="panel checkout"><div className="section-heading"><h2>Venta actual</h2><span className="count">{unidades} {unidades === 1 ? 'unidad' : 'unidades'}</span></div>{!lineas.length && <div className="empty-cart"><span aria-hidden="true">▧</span><b>Tu venta comienza aquí</b><p>Selecciona productos disponibles para venta.</p></div>}{lineas.map(p => <div className="cart-line" key={p.id}><div><b>{p.nombre}</b><small>{carrito[p.id]} × {dinero(p.precio)}</small><div className="quantity"><button aria-label={`Quitar una unidad de ${p.nombre}`} onClick={() => cantidad(p.id, carrito[p.id] - 1)}>−</button><span>{carrito[p.id]}</span><button aria-label={`Agregar una unidad de ${p.nombre}`} disabled={carrito[p.id]>=p.stock} onClick={() => cantidad(p.id, carrito[p.id] + 1)}>+</button><button className="remove-item" onClick={() => cantidad(p.id, 0)}>Quitar</button></div></div><b>{dinero(p.precio * carrito[p.id])}</b></div>)}<div className="checkout-total"><span>Total a cobrar</span><b>{dinero(total)}</b></div><label className="buyer-type-field">¿Quién realiza la compra?<select value={tipoComprador} onChange={e => setTipoComprador(e.target.value)} required><option value="">Selecciona una opción</option><option value="Venta General">Venta General</option><option value="Alumno">Alumno</option><option value="Maestro">Maestro</option></select></label><label>Efectivo recibido<input type="number" min="0" step="0.01" value={recibido} onChange={e => setRecibido(e.target.value)} placeholder="0.00" /></label><div className="quick-cash" aria-label="Importes rápidos">{[50,100,200,500].map(monto=><button type="button" key={monto} onClick={()=>setRecibido(String(monto))}>${monto}</button>)}</div><div className="change"><span>Cambio</span><b>{dinero(Math.max(0, cambio))}</b></div>{lineas.length > 0 && recibido !== '' && cambio < 0 && <p className="payment-error">Faltan {dinero(-cambio)} para completar el pago.</p>}<button className="primary full" disabled={!lineas.length || !tipoComprador || !recibido || !Number.isFinite(pago) || cambio < 0} onClick={()=>void cobrar()}>Cobrar {dinero(total)}</button>{ticket && <div className="receipt"><h3>Comprobante {ticket.id}</h3><p>Comprador: {ticket.persona}</p>{ticket.materiales.map((m, i) => <p key={i}>{m.cantidad} × {m.producto}<b>{dinero(m.cantidad * m.precio)}</b></p>)}</div>}</section></div></>}
    </main></div>
  </div>
}
