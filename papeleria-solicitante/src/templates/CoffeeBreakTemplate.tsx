import { useState, type FormEvent } from 'react'
import type { Seccion } from '../types'
import { supabase, supabaseConfigError } from '../lib/supabase'
import { explicarErrorSolicitud } from '../lib/errorSolicitud'

const fechaHoy = () => {
  const fecha = new Date()
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`
}

export function CoffeeBreakTemplate() {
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
      const folio = `CB-${crypto.randomUUID().replace(/-/g, '').slice(0,12).toUpperCase()}`
      const { error } = await supabase.from('solicitudes').insert({
        folio, tipo: 'coffee_break', solicitante_nombre: String(datos.get('solicitante') || '').trim(),
        solicitante_correo: String(datos.get('correo') || '').trim(), seccion: datos.get('seccion'), estado: 'Pendiente',
        materiales: [],
        datos_extra: { fecha: datos.get('fecha'), evento: datos.get('evento'), personas: Number(datos.get('personas')), lugar: datos.get('lugar'), hora: datos.get('hora'), productos_solicitados: String(datos.get('productos_solicitados') || '').trim(), descripcion: datos.get('descripcion') },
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

  return <main className="page maintenance-page coffee-request-page">
    <header className="maintenance-intro">
      <span className="maintenance-eyebrow">SERVICIOS PARA EVENTOS</span>
      <h1>Solicitud de Coffee Break</h1>
      <p>Comparte los datos de la junta y qué productos se necesitan para el evento.</p>
    </header>
    <form className="maintenance-form" onSubmit={enviar}>
      <section className="card maintenance-card" aria-labelledby="coffee-details-title">
        <div className="maintenance-card-heading"><span className="maintenance-step">1</span><div><h2 id="coffee-details-title">Datos de la junta</h2><p>Indica cuándo y dónde se realizará, y quién la solicita.</p></div></div>
        <div className="maintenance-fields">
          <label>Fecha del evento<input name="fecha" className="control" type="date" defaultValue={fechaHoy()} required /></label>
          <label>Sección<select name="seccion" className="control" defaultValue="" required><option value="" disabled>Selecciona una sección</option>{(['Kínder', 'Primaria', 'Secundaria', 'Preparatoria', 'Administrativo'] as Seccion[]).map(seccion => <option key={seccion}>{seccion}</option>)}</select></label>
          <label>Nombre del evento<input name="evento" className="control" type="text" placeholder="Nombre o motivo de la junta" required /></label>
          <label>Número de asistentes<input name="personas" className="control" type="number" min="1" step="1" placeholder="Cantidad de personas" required /></label>
          <label>Lugar<input name="lugar" className="control" type="text" placeholder="Edificio, salón o área" required /></label>
          <label>Hora del evento<input name="hora" className="control" type="time" required /></label>
          <label>Nombre de quien solicita<input name="solicitante" className="control" type="text" autoComplete="name" placeholder="Nombre completo" required /></label>
          <label>Correo electrónico<input name="correo" className="control" type="email" autoComplete="email" maxLength={254} placeholder="nombre@escuela.edu.mx" required /></label>
        </div>
      </section>
      <section className="card maintenance-card maintenance-description" aria-labelledby="coffee-products-title">
        <div className="maintenance-card-heading"><span className="maintenance-step">2</span><div><h2 id="coffee-products-title">Productos que se necesitan</h2><p>Especifica los productos y sus cantidades para la junta.</p></div></div>
        <label className="maintenance-description-label" htmlFor="coffee-products-request">Productos y cantidades</label>
        <textarea id="coffee-products-request" name="productos_solicitados" className="control" rows={4} minLength={3} maxLength={2000} placeholder="Por ejemplo: café para 20 personas, vasos y azúcar…" required />
      </section>
      <section className="card maintenance-card maintenance-description" aria-labelledby="coffee-notes-title">
        <div className="maintenance-card-heading"><span className="maintenance-step maintenance-step-optional">+</span><div><h2 id="coffee-notes-title">Notas adicionales <span>(opcional)</span></h2><p>Agrega indicaciones especiales para preparar el servicio.</p></div></div>
        <label className="maintenance-description-label" htmlFor="coffee-extra-description">Indicaciones</label>
        <textarea id="coffee-extra-description" name="descripcion" className="control" rows={3} maxLength={1000} placeholder="Detalles adicionales, si los hay…" />
      </section>
      <div className="maintenance-form-actions"><p>La solicitud se enviará a Administración para su revisión.</p><button className="btn btn-primary" type="submit" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar solicitud'}</button></div>
      {error && <p className="coffee-error maintenance-feedback" role="alert">{error}</p>}
      {enviada && <p className="coffee-success maintenance-feedback" role="status">Solicitud Coffee Break enviada correctamente a Administración.</p>}
    </form>
  </main>
}
