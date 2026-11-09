export interface ProductoCoffeeBreak {
  id: number
  nombre: string
  descripcion: string
}

// Catálogo independiente del material de papelería.
export const productosCoffeeBreak: ProductoCoffeeBreak[] = [
  { id: 1, nombre: 'Café', descripcion: 'Café para preparar' },
  { id: 2, nombre: 'Té', descripcion: 'Surtido de infusiones' },
  { id: 3, nombre: 'Agua', descripcion: 'Agua para los asistentes' },
  { id: 4, nombre: 'Jugo', descripcion: 'Jugo individual' },
  { id: 5, nombre: 'Galletas', descripcion: 'Galletas surtidas' },
  { id: 6, nombre: 'Pan dulce', descripcion: 'Piezas individuales' },
  { id: 7, nombre: 'Azúcar', descripcion: 'Sobres individuales' },
  { id: 8, nombre: 'Crema para café', descripcion: 'Porciones individuales' },
  { id: 9, nombre: 'Vasos', descripcion: 'Vasos desechables' },
  { id: 10, nombre: 'Servilletas', descripcion: 'Paquete de servilletas' },
]
