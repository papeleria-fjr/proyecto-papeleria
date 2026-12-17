import { useEffect, useState } from 'react'
import { Header } from './components/Header'
import { SolicitanteTemplate } from './templates/SolicitanteTemplate'
import { CoffeeBreakTemplate } from './templates/CoffeeBreakTemplate'
import { MantenimientoTemplate } from './templates/MantenimientoTemplate'
import type { Pedido, Solicitante } from './types'
import { supabase, supabaseConfigError } from './lib/supabase'
import type { Producto } from './types'

const inicial: Pedido = { id:'', solicitante:{nombre:'',correo:'',seccion:'Primaria'}, cantidades:{}, estado:'Borrador', fecha:'' }

export default function App() {
  const [pestana, setPestana] = useState<'papeleria' | 'coffee' | 'mantenimiento'>('papeleria')
  const [pedido,setPedido]=useState<Pedido>(inicial)
  const [catalogo,setCatalogo]=useState<Producto[]>([])
  const [cargandoCatalogo,setCargandoCatalogo]=useState(true)
  const [errorCatalogo,setErrorCatalogo]=useState('')
  useEffect(()=>{
    if(!supabase){setCargandoCatalogo(false);setErrorCatalogo('No hay conexión con Supabase. Revisa el .env.local principal.');return}
    let activo=true
    const cargar=async()=>{
      const {data,error}=await supabase.from('catalogo_publico').select('id,nombre,descripcion,precio_venta,unidad,existencia').order('nombre')
      if(!activo)return
      if(error){setErrorCatalogo(`No se pudo cargar el catálogo de Supabase: ${error.message}`);setCargandoCatalogo(false);return}
      setCatalogo((data||[]).map((p:any)=>({id:Number(p.id),nombre:p.nombre,descripcion:p.descripcion,precio:Number(p.precio_venta),unidad:p.unidad,stock:Number(p.existencia)})))
      setErrorCatalogo('');setCargandoCatalogo(false)
    }
    void cargar()
    const canal=supabase.channel('solicitante-catalogo').on('postgres_changes',{event:'*',schema:'public',table:'productos'},()=>void cargar()).subscribe()
    const timer=window.setInterval(()=>void cargar(),30000)
    return()=>{activo=false;window.clearInterval(timer);void supabase.removeChannel(canal)}
  },[])
  const cambiarCantidad=(id:number,cantidad:number)=>{const producto=catalogo.find(item=>item.id===id);if(!producto)return;setPedido(p=>({...p,cantidades:{...p.cantidades,[id]:Math.max(0,Math.min(producto.stock,Math.trunc(cantidad)))}}))}
  const actualizarSolicitante=(solicitante:Solicitante)=>setPedido(p=>({...p,solicitante}))
  const enviar=async()=>{if(!pedido.solicitante.nombre.trim()||!pedido.solicitante.correo.trim()){alert('Completa tu nombre y correo antes de enviar.');return} if(!supabase){alert(supabaseConfigError?'Falta configurar la conexión de Supabase en el archivo .env.local.':'No hay conexión con Supabase.');return} const folio=`PAP-${crypto.randomUUID().replace(/-/g,'').slice(0,12).toUpperCase()}`; const materiales=Object.entries(pedido.cantidades).filter(([,cantidad])=>cantidad>0).map(([id,cantidad])=>({producto_id:Number(id),producto:catalogo.find(p=>p.id===Number(id))?.nombre || `Producto ${id}`,cantidad})); if(!materiales.length){alert('Agrega al menos un material antes de enviar.');return} const {error}=await supabase.from('solicitudes').insert({folio,tipo:'papeleria',solicitante_nombre:pedido.solicitante.nombre.trim(),solicitante_correo:pedido.solicitante.correo.trim(),seccion:pedido.solicitante.seccion,materiales,estado:'Pendiente',datos_extra:{fecha_solicitud:new Date().toISOString()}}); if(error){alert(`No se pudo enviar la solicitud: ${error.message}`);return} setPedido({...inicial,cantidades:{}}); alert(`Solicitud ${folio} enviada. Guarda el folio para consultar su estado.`)}
  return <>
    <Header />
    <nav className="request-tabs" aria-label="Tipo de solicitud">
      <button className={pestana === 'papeleria' ? 'active' : ''} aria-current={pestana === 'papeleria' ? 'page' : undefined} onClick={() => setPestana('papeleria')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z"/><path d="M4 6h13M8 8.5v7"/></svg><span>Papelería solicitante</span>
      </button>
      <button className={pestana === 'coffee' ? 'active' : ''} aria-current={pestana === 'coffee' ? 'page' : undefined} onClick={() => setPestana('coffee')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M7 3v2M12 3v2M17 3v2"/></svg><span>Solicitud Coffee Break</span>
      </button>
      <button className={pestana === 'mantenimiento' ? 'active' : ''} aria-current={pestana === 'mantenimiento' ? 'page' : undefined} onClick={() => setPestana('mantenimiento')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6.5 3 3M4 20l6.5-6.5M12 5l2-2 5 5-2 2M3 21l2.5-.5L8 18l-2-2-2.5 2.5L3 21ZM13 11l-2 2"/></svg><span>Solicitud de Mantenimiento</span>
      </button>
    </nav>
    {pestana === 'papeleria'
      ? <SolicitanteTemplate pedido={pedido} productos={catalogo} catalogoCargando={cargandoCatalogo} catalogoError={errorCatalogo} actualizarSolicitante={actualizarSolicitante} cambiarCantidad={cambiarCantidad} enviar={enviar}/>
      : pestana === 'coffee' ? <CoffeeBreakTemplate /> : <MantenimientoTemplate />}
  </>
}
