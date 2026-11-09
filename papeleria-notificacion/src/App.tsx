import { NotificacionTemplate } from './templates/NotificacionTemplate'
import type { Pedido } from './types'

const pedido: Pedido = { id:'PAP-0248', solicitante:{nombre:'Valeria Almanza Rocha',telefono:'833 123 4567',seccion:'Primaria'}, cantidades:{1:2,2:1,3:4}, estado:'Listo', fecha:'11 de septiembre de 2026 • 10:35 a. m.' }

export default function App() {
  return <NotificacionTemplate pedido={pedido} volver={()=>alert('Notificación confirmada.')}/>
}
