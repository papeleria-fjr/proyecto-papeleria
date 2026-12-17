export type Seccion = 'Kínder' | 'Primaria' | 'Secundaria' | 'Preparatoria'
export type EstadoPedido = 'Borrador' | 'Pendiente' | 'Aprobado' | 'Preparando' | 'Listo' | 'Rechazado'
export type Vista = 'solicitante' | 'director' | 'cajero' | 'notificacion'

export interface Producto {
  id: number
  sku?: string
  nombre: string
  descripcion: string
  categoria?: string
  precio: number
  stock: number
  activo: boolean
}

export interface Solicitud {
  id: string
  fecha: string
  solicitante: string
  materiales: { producto: string; cantidad: number }[]
}

export interface Solicitante {
  nombre: string
  telefono: string
  seccion: Seccion
}

export interface Pedido {
  id: string
  solicitante: Solicitante
  cantidades: Record<number, number>
  estado: EstadoPedido
  fecha: string
}
