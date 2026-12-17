import { useState, type FormEvent } from 'react'
import type { Seccion } from '../types'
import { supabase, supabaseConfigError } from '../lib/supabase'
import { explicarErrorSolicitud } from '../lib/errorSolicitud'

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
    if (!supabase) { setError(supabaseConfigError ? 'Falta configurar Supabase en .env.local.' : 'No hay conexión con Supabase.'); return }
    setEnviando(true)
    try {
      const folio = `MT-${crypto.randomUUID().replace(/-/g, '').slice(0,12).toUpperCase()}`
      const { error } = await supabase.from('solicitudes').insert({
        folio, tipo: 'mantenimiento', solicitante_nombre: String(datos.get('solicitante') || '').trim(),
        solicitante_correo: String(datos.get('correo') || '').trim(), seccion: datos.get('seccion'), materiales: [], estado: 'Pendiente',
        datos_extra: { fecha: datos.get('fecha'), lugar: datos.get('lugar'), descripcion: datos.get('descripcion') },
      })
      if (error) throw error
      setEnviada(true)
      formulario.reset()
    } catch (error) {
      setError(`No se pudo enviar la solicitud a Administración. ${explicarErrorSolicitud(error)}`)
    } finally {
      setEnviando(false)
    }
  }

  return <main className="page maintenance-page">
    <header className="maintenance-intro">
      <span className="maintenance-eyebrow">SERVICIOS GENERALES</span>
      <h1>Solicitud de mantenimiento</h1>
      <p>Reporta una reparación o necesidad de mantenimiento. Administración dará seguimiento a tu solicitud.</p>
    </header>
    <form className="maintenance-form" onSubmit={enviar}>
      <section className="card maintenance-card" aria-labelledby="maintenance-contact-title">
        <div className="maintenance-card-heading"><span className="maintenance-step">1</span><div><h2 id="maintenance-contact-title">Datos de la solicitud</h2><p>Indica quién reporta y dónde se necesita atención.</p></div></div>
        <div className="maintenance-fields">
          <label>Fecha del reporte<input name="fecha" className="control" type="date" defaultValue={fechaHoy()} required /></label>
          <label>Sección<select name="seccion" className="control" defaultValue="" required><option value="" disabled>Selecciona una sección</option>{(['Kínder', 'Primaria', 'Secundaria', 'Preparatoria', 'Administrativo'] as Seccion[]).map(seccion => <option key={seccion}>{seccion}</option>)}</select></label>
          <label>Nombre de quien solicita<input name="solicitante" className="control" type="text" autoComplete="name" maxLength={160} placeholder="Nombre completo" required /></label>
          <label>Correo electrónico<input name="correo" className="control" type="email" autoComplete="email" maxLength={254} placeholder="nombre@escuela.edu.mx" required /></label>
          <label className="maintenance-location">Lugar que requiere atención<input name="lugar" className="control" type="text" maxLength={300} placeholder="Edificio, salón o área" required /></label>
        </div>
      </section>
      <section className="card maintenance-card maintenance-description" aria-labelledby="maintenance-description-title">
        <div className="maintenance-card-heading"><span className="maintenance-step">2</span><div><h2 id="maintenance-description-title">Describe lo que sucede</h2><p>Incluye el problema y cualquier referencia útil para localizarlo.</p></div></div>
        <label className="maintenance-description-label" htmlFor="maintenance-description">Descripción del problema</label>
        <textarea id="maintenance-description" name="descripcion" className="control" rows={5} maxLength={2000} placeholder="Por ejemplo: la lámpara del salón 12 no enciende desde ayer…" required />
        <small className="maintenance-hint">Evita incluir información personal que no sea necesaria.</small>
      </section>
      <div className="maintenance-form-actions">
        <p>La solicitud se enviará a Administración para su revisión.</p>
        <button className="btn btn-primary" type="submit" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar solicitud'}</button>
      </div>
      {error && <p className="coffee-error maintenance-feedback" role="alert">{error}</p>}
      {enviada && <p className="coffee-success maintenance-feedback" role="status">Solicitud enviada correctamente a Administración.</p>}
    </form>
  </main>
}
