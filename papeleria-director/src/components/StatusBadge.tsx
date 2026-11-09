import type { EstadoPedido } from '../types'

export function StatusBadge({ estado }: { estado: EstadoPedido }) {
  return <span className={`badge badge-${estado.toLowerCase()}`}>{estado.toUpperCase()}</span>
}
