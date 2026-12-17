export type Rol = 'admin' | 'user_manager' | 'director' | 'cashier' | 'requester'

export type VistaAdmin =
  | 'productos'
  | 'solicitudes'
  | 'reportes'
  | 'usuarios'
  | 'proveedores'

export type EstatusSolicitud =
  | 'Pendiente'
  | 'Autorizada'
  | 'Preparando'
  | 'Listo para entregar'
  | 'Entregado'
  | 'Rechazada'

export interface Producto {
  id: number
  nombre: string
  unidad: string
  precioCompra: number
  precioVenta: number
  stock: number
  stockMinimo: number
  activo: boolean
  archivado?: boolean
  visibleSolicitudes: boolean
  proveedor: string
  categoria?: CategoriaProducto
}

export type CategoriaProducto = 'Papelería' | 'Coffee break' | 'Mantenimiento / plomería'

export interface ItemCarrito {
  producto: Producto
  cantidad: number
}

export type Seccion = 'Kínder' | 'Primaria' | 'Secundaria' | 'Preparatoria' | 'Administrativo'
export type SeccionDirector = Exclude<Seccion, 'Administrativo'>

export interface MaterialSolicitud {
  producto: string
  cantidad: number
}

export interface Solicitud {
  materiales: MaterialSolicitud[]
  seccion: Seccion
  correoEnviadoEn?: string
  // Resumen para los reportes existentes; los detalles están en materiales.
  id: string
  folio: string
  producto: string
  cantidad: number
  solicitante: string
  correo: string
  estatus: EstatusSolicitud
  autorizo?: string
  fecha: string
  entregado: number
}

export interface SolicitudCoffeeBreak {
  id: string
  solicitudId: string
  correo: string
  fecha: string
  seccion: Seccion
  evento: string
  productosSolicitados?: string
  personas: number
  lugar: string
  hora: string
  solicitante: string
  descripcion?: string
  materiales: MaterialSolicitud[]
  recibidoEn: string
  estatus: EstatusSolicitud
}

export interface SolicitudMantenimiento {
  id: string
  solicitudId: string
  correo: string
  fecha: string
  seccion: Seccion
  lugar: string
  solicitante: string
  descripcion: string
  recibidoEn: string
  estatus: EstatusSolicitud
}

export interface Usuario {
  id: string
  correo: string
  nombre: string
  rol: Rol
  seccionDirector?: SeccionDirector | null
  estatus: 'Activo' | 'Inactivo'
}

export interface Proveedor {
  id: number
  nombre: string
  contacto: string
}

export interface VentaReporte {
  folio: string
  fecha: string
  comprador: string
  total: number
  recibido: number
  cambio: number
  materiales: { producto: string; cantidad: number; precio: number }[]
}
// Compatibilidad con la pantalla de registro de ventas.
