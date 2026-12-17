import type { Producto } from '../types'

// Datos de muestra antiguos: el catálogo activo se consulta desde Supabase.
export const productos: Pick<Producto, 'id' | 'nombre' | 'descripcion' | 'precio'>[] = [
  { id: 1, nombre: 'Hojas blancas carta', descripcion: 'Paquete de 500 hojas', precio: 115 },
  { id: 2, nombre: 'Marcadores para pizarrón', descripcion: 'Paquete de 4 colores', precio: 82 },
  { id: 3, nombre: 'Pegamento en barra', descripcion: 'Presentación de 40 g', precio: 28 },
  { id: 4, nombre: 'Cartulina de colores', descripcion: 'Paquete de 20 piezas', precio: 64 },
  { id: 5, nombre: 'Tijeras escolares', descripcion: 'Punta redonda', precio: 45 },
  { id: 6, nombre: 'Cinta adhesiva', descripcion: 'Rollo transparente', precio: 32 },
]
