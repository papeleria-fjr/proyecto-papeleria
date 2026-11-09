import { useState } from 'react'
import { Header } from './components/Header'
import { SolicitanteTemplate } from './templates/SolicitanteTemplate'
import { CoffeeBreakTemplate } from './templates/CoffeeBreakTemplate'
import { MantenimientoTemplate } from './templates/MantenimientoTemplate'
import type { Pedido, Solicitante } from './types'

const inicial: Pedido = { id:'', solicitante:{nombre:'',correo:'',seccion:'Primaria'}, cantidades:{}, estado:'Borrador', fecha:'' }

export default function App() {
  const [pestana, setPestana] = useState<'papeleria' | 'coffee' | 'mantenimiento'>('papeleria')
  const [pedido,setPedido]=useState<Pedido>(inicial)
  const cambiarCantidad=(id:number,cantidad:number)=>setPedido(p=>({...p,cantidades:{...p.cantidades,[id]:Math.max(0,cantidad)}}))
  const actualizarSolicitante=(solicitante:Solicitante)=>setPedido(p=>({...p,solicitante}))
  const enviar=async()=>{try { const nueva={...pedido,id:`PAP-${Date.now().toString().slice(-6)}`,estado:'Pendiente' as const,fecha:new Intl.DateTimeFormat('es-MX',{dateStyle:'long',timeStyle:'short'}).format(new Date())}; const r=await fetch('/api/solicitudes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(nueva)}); if(!r.ok) throw Error(); setPedido({...inicial,cantidades:{}}); alert(`Solicitud ${nueva.id} enviada al director.`) } catch { alert('No se pudo enviar. Verifica que la API local esté ejecutándose en el puerto 3001.') }}
  return <>
    <Header contexto={pestana === 'coffee' ? 'Encargado de sección • Coffee break' : pestana === 'mantenimiento' ? 'Encargado de sección • Mantenimiento' : 'Encargado de sección • Nueva solicitud'} />
    <nav className="request-tabs" aria-label="Tipo de solicitud">
      <button className={pestana === 'papeleria' ? 'active' : ''} aria-current={pestana === 'papeleria' ? 'page' : undefined} onClick={() => setPestana('papeleria')}>Papelería solicitante</button>
      <button className={pestana === 'coffee' ? 'active' : ''} aria-current={pestana === 'coffee' ? 'page' : undefined} onClick={() => setPestana('coffee')}>Solicitud Coffee Break</button>
      <button className={pestana === 'mantenimiento' ? 'active' : ''} aria-current={pestana === 'mantenimiento' ? 'page' : undefined} onClick={() => setPestana('mantenimiento')}>Solicitud de Mantenimiento</button>
    </nav>
    {pestana === 'papeleria'
      ? <SolicitanteTemplate pedido={pedido} actualizarSolicitante={actualizarSolicitante} cambiarCantidad={cambiarCantidad} enviar={enviar}/>
      : pestana === 'coffee' ? <CoffeeBreakTemplate /> : <MantenimientoTemplate />}
  </>
}
