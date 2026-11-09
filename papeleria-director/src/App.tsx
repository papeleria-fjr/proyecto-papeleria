import { useEffect, useState } from 'react'
import { DirectorTemplate } from './templates/DirectorTemplate'
import type { Pedido } from './types'

export default function App() {
  const [pedidos,setPedidos]=useState<Pedido[]>([])
  const [error,setError]=useState('')
  useEffect(()=>{let activo=true; const cargar=async()=>{try{const r=await fetch('/api/solicitudes');if(!r.ok)throw Error();const lista=await r.json();if(activo)setPedidos(lista)}catch{if(activo)setError('No hay conexión con la API. Inicia el servidor local en el puerto 3001.')}}; cargar();const timer=setInterval(cargar,2000);return()=>{activo=false;clearInterval(timer)}},[])
  const cambiar=async(p:Pedido,estado:Pedido['estado'])=>{try{const r=await fetch(`/api/solicitudes/${encodeURIComponent(p.id)}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({estado})});if(!r.ok)throw Error();setPedidos(xs=>xs.map(x=>x.id===p.id?{...x,estado}:x));setError('')}catch{setError('No se pudo actualizar la solicitud. Verifica el servidor local.')}}
  return <DirectorTemplate pedidos={pedidos} aprobar={p=>cambiar(p,'Aprobado')} rechazar={p=>cambiar(p,'Rechazado')} error={error}/>
}
