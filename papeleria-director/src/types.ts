export type Seccion = 'Kínder' | 'Primaria' | 'Secundaria' | 'Preparatoria'
export type SeccionDirector = Seccion
export type EstadoPedido = 'Borrador' | 'Pendiente' | 'Aprobado' | 'Preparando' | 'Listo' | 'Entregado' | 'Rechazado'
export type Vista = 'solicitante' | 'director' | 'cajero' | 'notificacion'

export interface Producto {
  id: number
  nombre: string
  descripcion: string
  precio: number
}

export interface Solicitante {
  nombre: string
  correo: string
  telefono?: string
  seccion: Seccion
}

export interface MaterialPedido { producto: string; cantidad: number }

export interface Pedido {
  id: string
  folio: string
  solicitante: Solicitante
  materiales: MaterialPedido[]
  cantidades: Record<number, number>
  estado: EstadoPedido
  fecha: string
}
