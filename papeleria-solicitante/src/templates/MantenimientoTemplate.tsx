import { useState, type FormEvent } from 'react'
import type { Seccion } from '../types'

const fechaHoy = () => {
  const fecha = new Date()
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`
}

export function MantenimientoTemplate() {
  const [enviada, setEnviada] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setEnviada(false)
    setError('')
    const formulario = evento.currentTarget
    const datos = new FormData(formulario)
    const baseApi = (import.meta.env.VITE_INTEGRATED_API_URL || '/api').replace(/\/$/, '')
    setEnviando(true)
    try {
      const url = `${baseApi}/mantenimiento-solicitudes`
      const opciones: RequestInit = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fecha: datos.get('fecha'),
          seccion: datos.get('seccion'),
          lugar: datos.get('lugar'),
          solicitante: datos.get('solicitante'),
          descripcion: datos.get('descripcion'),
        }),
      }
      let respuesta: Response
      try {
        respuesta = await fetch(url, opciones)
      } catch (error) {
        if (baseApi !== '/api') throw error
        // Permite enviar desde la app solicitante aunque el proxy local no pueda
        // alcanzar el servidor integrado; su API habilita CORS para este flujo.
        respuesta = await fetch(`http://${window.location.hostname}:5173/api/mantenimiento-solicitudes`, opciones)
      }
      if (respuesta.status >= 500 && baseApi === '/api') {
        respuesta = await fetch(`http://${window.location.hostname}:5173/api/mantenimiento-solicitudes`, opciones)
      }
      if (!respuesta.ok) {
        const detalle = await respuesta.json().catch(() => null) as { error?: string } | null
        throw new Error(detalle?.error || `Administración respondió con error (${respuesta.status}).`)
      }
      setEnviada(true)
      formulario.reset()
    } catch (error) {
      const detalle = error instanceof Error ? error.message : ''
      setError(`No se pudo enviar la solicitud a Administración. ${detalle || 'Verifica que SISTEMA-PAPELERIA-INTEGRADO esté abierto en el puerto 5173 e intenta de nuevo.'}`)
    } finally {
      setEnviando(false)
    }
  }

  return <main className="page coffee-page">
    <h1>COLEGIO FÉLIX DE JESÚS ROUGIER TAMPICO</h1>
    <p className="subtitle">SOLICITUD DE MANTENIMIENTO</p>
    <form onSubmit={enviar}>
      <section className="card coffee-fields">
        <label>Fecha<input name="fecha" className="control" type="date" defaultValue={fechaHoy()} required /></label>
        <label>Sección<select name="seccion" className="control" defaultValue="" required><option value="" disabled>Selecciona una sección</option>{(['Kínder', 'Primaria', 'Secundaria', 'Preparatoria'] as Seccion[]).map(seccion => <option key={seccion}>{seccion}</option>)}</select></label>
        <label>Solicita<input name="solicitante" className="control" type="text" maxLength={160} placeholder="Nombre de quien solicita" required /></label>
        <label className="maintenance-location">Lugar<input name="lugar" className="control" type="text" maxLength={300} placeholder="Edificio, salón o área que requiere mantenimiento" required /></label>
      </section>
      <section className="card coffee-extra-description maintenance-description">
        <label htmlFor="maintenance-description">Descripción detallada</label>
        <p className="muted">Explica qué mantenimiento se requiere y en dónde; incluye referencias que ayuden a localizar el área.</p>
        <textarea id="maintenance-description" name="descripcion" className="control" rows={6} maxLength={2000} placeholder="Describe el problema, el área exacta y cualquier detalle relevante…" required />
      </section>
      <div className="coffee-submit"><button className="btn btn-primary" type="submit" disabled={enviando}>{enviando ? 'Enviando a Administración…' : 'Enviar solicitud de mantenimiento'}</button></div>
      {error && <p className="coffee-error" role="alert">{error}</p>}
      {enviada && <p className="coffee-success" role="status">Solicitud de mantenimiento enviada correctamente a Administración.</p>}
    </form>
  </main>
}
