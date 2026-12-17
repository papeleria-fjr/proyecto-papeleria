export type Rol = 'admin' | 'user_manager' | 'director' | 'cashier' | 'requester'
export type SeccionDirector = 'Kínder' | 'Primaria' | 'Secundaria' | 'Preparatoria'

export type Usuario = {
  id: string
  nombre: string
  correo: string
  rol: Rol
  seccionDirector?: SeccionDirector | null
  estatus: 'Activo' | 'Inactivo'
}
