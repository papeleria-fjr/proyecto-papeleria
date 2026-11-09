import { useState, type FormEvent } from 'react'
import { productosCoffeeBreak } from '../data/productosCoffeeBreak'
import type { Seccion } from '../types'

const fechaHoy = () => {
  const fecha = new Date()
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`
}

export function CoffeeBreakTemplate() {
  const [cantidades, setCantidades] = useState<Record<number, number>>({})
  const [enviada, setEnviada] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const seleccionados = productosCoffeeBreak.filter(producto => cantidades[producto.id] > 0)

  function cambiarCantidad(id: number, cantidad: number) {
    setCantidades(actuales => ({ ...actuales, [id]: Math.max(0, cantidad) }))
    setEnviada(false)
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setEnviada(false)
    setError('')
    const formulario = evento.currentTarget
    const datos = new FormData(formulario)
    const baseApi = (import.meta.env.VITE_INTEGRATED_API_URL || '/api').replace(/\/$/, '')
    setEnviando(true)
    try {
      const respuesta = await fetch(`${baseApi}/coffee-break-solicitudes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fecha: datos.get('fecha'), seccion: datos.get('seccion'), evento: datos.get('evento'),
          personas: Number(datos.get('personas')), lugar: datos.get('lugar'), hora: datos.get('hora'),
          solicitante: datos.get('solicitante'), descripcion: datos.get('descripcion'), materiales: seleccionados.map(producto => ({
            producto: producto.nombre, cantidad: cantidades[producto.id],
          })),
        }),
      })
      if (!respuesta.ok) throw new Error('No se pudo registrar la solicitud en el sistema integrado.')
      setEnviada(true)
      setCantidades({})
      formulario.reset()
    } catch {
      setError('No se pudo enviar la solicitud a Administración. Verifica que SISTEMA-PAPELERIA-INTEGRADO esté abierto e intenta de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  return <main className="page coffee-page">
      <h1>Solicitud para juntas Coffee Break</h1>
      <p className="subtitle">Completa los datos de la junta y selecciona los productos disponibles en almacén.</p>
      <form onSubmit={enviar}>
        <section className="card coffee-fields">
          <label>Fecha<input name="fecha" className="control" type="date" defaultValue={fechaHoy()} required /></label>
          <label>Sección<select name="seccion" className="control" defaultValue="" required><option value="" disabled>Selecciona una sección</option>{(['Kínder', 'Primaria', 'Secundaria', 'Preparatoria'] as Seccion[]).map(seccion => <option key={seccion}>{seccion}</option>)}</select></label>
          <label>Evento<input name="evento" className="control" type="text" placeholder="Nombre o motivo de la junta" required /></label>
          <label>Personas<input name="personas" className="control" type="number" min="1" step="1" placeholder="Número de asistentes" required /></label>
          <label>Lugar<input name="lugar" className="control" type="text" placeholder="Lugar de la junta" required /></label>
          <label>Hora<input name="hora" className="control" type="time" required /></label>
          <label className="coffee-requester">Solicita<input name="solicitante" className="control" type="text" placeholder="Nombre de quien solicita" required /></label>
        </section>
        <section className="card coffee-catalog">
          <div><h2>Catálogo de Coffee Break</h2><p className="muted">Selecciona los productos de Coffee Break disponibles y sus cantidades.</p></div>
          <div className="coffee-product-list">{productosCoffeeBreak.map(producto => <article className="coffee-product" key={producto.id}>
            <div><strong>{producto.nombre}</strong><small>{producto.descripcion}</small></div>
            <div className="stepper"><button type="button" aria-label={`Quitar ${producto.nombre}`} onClick={() => cambiarCantidad(producto.id, (cantidades[producto.id] || 0) - 1)}>−</button><b>{cantidades[producto.id] || 0}</b><button type="button" aria-label={`Agregar ${producto.nombre}`} onClick={() => cambiarCantidad(producto.id, (cantidades[producto.id] || 0) + 1)}>+</button></div>
          </article>)}</div>
          <p className="coffee-selected">{seleccionados.length ? seleccionados.map(producto => `${cantidades[producto.id]} × ${producto.nombre}`).join(' · ') : 'Aún no seleccionas productos.'}</p>
        </section>
        <section className="card coffee-extra-description">
          <label htmlFor="coffee-extra-description">Descripción adicional <span>(opcional)</span></label>
          <textarea id="coffee-extra-description" name="descripcion" className="control" rows={4} maxLength={1000} placeholder="Agrega productos o detalles que no estén en el catálogo…" />
        </section>
        <div className="coffee-submit"><button className="btn btn-primary" type="submit" disabled={!seleccionados.length || enviando}>{enviando ? 'Enviando a Administración…' : 'Enviar solicitud Coffee Break'}</button></div>
        {error && <p className="coffee-error" role="alert">{error}</p>}
        {enviada && <p className="coffee-success" role="status">Solicitud Coffee Break enviada correctamente a Administración.</p>}
      </form>
    </main>
}
