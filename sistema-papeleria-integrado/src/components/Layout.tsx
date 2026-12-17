import { useState, type ReactNode } from 'react'
import type { Rol, VistaAdmin } from '../types'
import logoFelix from '../img/Copia de logotipo_nuevo-1.png'

type IconName = 'productos' | 'solicitudes' | 'reportes' | 'usuarios' | 'proveedores'

function NavIcon({ name }: { name: IconName }) {
  const props = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const }
  if (name === 'productos') return <svg {...props}><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/></svg>
  if (name === 'solicitudes') return <svg {...props}><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5h6M9 10h6M9 14h6M9 18h3"/><path d="M9 3h6v3H9z"/></svg>
  if (name === 'reportes') return <svg {...props}><path d="M4 20V11h4v9M10 20V5h4v15M16 20v-8h4v8"/></svg>
  if (name === 'usuarios') return <svg {...props}><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5.5a3 3 0 0 1 0 5.8M18 14c1.8.8 3 2.6 3 4.7"/></svg>
  return <svg {...props}><path d="M3 7h11v12H3zM14 11h4l3 3v5h-7"/><circle cx="7" cy="19" r="2"/><circle cx="18" cy="19" r="2"/></svg>
}

interface Props {
  rol: Rol
  vista: VistaAdmin
  cambiar: (vista: VistaAdmin) => void
  salir: () => void
  children: ReactNode
}

export function Layout({
  rol,
  vista,
  cambiar,
  salir,
  children,
}: Props) {
  const [colapsada, setColapsada] = useState(false)
  const grupos: { titulo: string; opciones: [VistaAdmin, string, IconName][] }[] = [
    { titulo: 'Operaciones', opciones: [
      ...(rol === 'director' ? [] : [['productos', 'Productos', 'productos'] as [VistaAdmin, string, IconName]]),
      ['solicitudes', 'Solicitudes', 'solicitudes'],
      ['reportes', 'Reportes', 'reportes'],
    ] },
    ...(rol === 'director' ? [] : [{ titulo: 'Gestión', opciones: [
      ['usuarios', 'Usuarios', 'usuarios'],
      ['proveedores', 'Proveedores', 'proveedores'],
    ] as [VistaAdmin, string, IconName][] }]),
  ]

  return (
    <div className={`shell ${colapsada ? 'shell-collapsed' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-brand-row">
          <img className="brand-logo" src={logoFelix} alt="Félix Educación Bilingüe y Católica" />
          <button className="sidebar-toggle" type="button" onClick={() => setColapsada(value => !value)} aria-label={colapsada ? 'Expandir menú' : 'Contraer menú'} title={colapsada ? 'Expandir menú' : 'Contraer menú'}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 9l-3 3 3 3"/></svg>
          </button>
        </div>
        <div className="sidebar-panel-label">{rol === 'director' ? 'Panel de dirección' : 'Panel administrativo'}</div>

        <nav aria-label="Navegación principal">
          {grupos.map(grupo => (
            <div className="sidebar-nav-group" key={grupo.titulo}>
              <div className="sidebar-group-label">{grupo.titulo}</div>
              {grupo.opciones.map(([id, texto, icono]) => (
                <button key={id} type="button" className={vista === id ? 'active' : ''} onClick={() => cambiar(id)} title={texto} aria-current={vista === id ? 'page' : undefined}>
                  <NavIcon name={icono} /><span>{texto}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <button className="logout" onClick={salir}><span className="logout-icon" aria-hidden="true">↪</span><span>Cerrar sesión</span></button>
      </aside>

      <section className="workspace">
        {children}
      </section>
    </div>
  )
}
