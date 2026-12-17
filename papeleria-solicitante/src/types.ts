export type Seccion = 'Kínder' | 'Primaria' | 'Secundaria' | 'Preparatoria' | 'Administrativo'
export type EstadoPedido = 'Borrador' | 'Pendiente' | 'Aprobado' | 'Preparando' | 'Listo' | 'Rechazado'
export type Vista = 'solicitante' | 'director' | 'cajero' | 'notificacion'

export interface Producto {
  id: number
  nombre: string
  descripcion: string
  precio: number
  unidad: string
  stock: number
}

export interface Solicitante {
  nombre: string
  correo: string
  seccion: Seccion
}

export interface Pedido {
  id: string
  solicitante: Solicitante
  cantidades: Record<number, number>
  estado: EstadoPedido
  fecha: string
}
