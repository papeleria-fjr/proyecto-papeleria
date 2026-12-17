import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { CategoriaProducto, Producto } from '../types'

type Props = {
  productos: Producto[]
  agregarProducto: (producto: Omit<Producto, 'id'>) => Promise<string | null>
  editarProducto: (producto: Producto) => Promise<string | null>
  eliminarProducto: (id: number) => Promise<string | null>
  archivarProducto: (id: number, archivado: boolean) => Promise<string | null>
}

const categorias: CategoriaProducto[] = ['Papelería', 'Coffee break', 'Mantenimiento / plomería']
const inicial = { nombre: '', unidad: 'Pieza', precioCompra: '', precioVenta: '', stock: '0', stockMinimo: '0', activo: false, visibleSolicitudes: true, proveedor: '', categoria: 'Papelería' as CategoriaProducto }
const dinero = (valor: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(valor)
const normalizar = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function Productos({ productos, agregarProducto, editarProducto, eliminarProducto, archivarProducto }: Props) {
  const [buscar, setBuscar] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const [filtroArchivo, setFiltroArchivo] = useState<'activos' | 'archivados' | 'todos'>('activos')
  const [filtroArea, setFiltroArea] = useState<'Todas' | CategoriaProducto>('Todas')
  const [abierto, setAbierto] = useState(false)
  const [editando, setEditando] = useState<Producto | null>(null)
  const [formulario, setFormulario] = useState(inicial)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [errorEliminar, setErrorEliminar] = useState('')
  const [eliminando, setEliminando] = useState<number | null>(null)
  const [productoParaArchivar, setProductoParaArchivar] = useState<number | null>(null)
  const nombreRef = useRef<HTMLInputElement>(null)
  const esPapeleria = formulario.categoria === 'Papelería'

  const abrir = (producto?: Producto) => {
    setEditando(producto || null)
    setFormulario(producto ? {
      nombre: producto.nombre, unidad: producto.unidad, proveedor: producto.proveedor,
      precioCompra: producto.precioCompra > 0 ? String(producto.precioCompra) : '', precioVenta: producto.precioVenta > 0 ? String(producto.precioVenta) : '',
      stock: String(producto.stock), stockMinimo: String(producto.stockMinimo), activo: producto.activo, visibleSolicitudes: producto.visibleSolicitudes, categoria: producto.categoria || 'Papelería',
    } : inicial)
    setError(''); setMensaje(''); setAbierto(true)
    requestAnimationFrame(() => {
      nombreRef.current?.focus()
      nombreRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    })
  }
  const guardar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    const producto = {
      nombre: formulario.nombre.trim(), unidad: formulario.unidad.trim(), proveedor: formulario.proveedor.trim(),
      categoria: formulario.categoria,
      precioCompra: Number(formulario.precioCompra), precioVenta: Number(formulario.precioVenta),
      stock: Number(formulario.stock), stockMinimo: Number(formulario.stockMinimo), activo: esPapeleria && formulario.activo, visibleSolicitudes: esPapeleria && formulario.visibleSolicitudes,
    }
    if (!producto.nombre || !producto.unidad || (producto.activo && producto.precioVenta <= 0) ||
      [producto.precioCompra, producto.precioVenta, producto.stock, producto.stockMinimo].some(n => !Number.isFinite(n) || n < 0) ||
      !Number.isSafeInteger(producto.stock) || !Number.isSafeInteger(producto.stockMinimo)) {
      setError('Completa los datos. Las cantidades deben ser números enteros y los precios no pueden ser negativos.')
      return
    }
    const duplicado = productos.find(actual => normalizar(actual.nombre.trim()) === normalizar(producto.nombre) && actual.id !== editando?.id)
    if (duplicado) {
      setError(`Ya existe «${duplicado.nombre}» en el inventario. Busca ese artículo y edítalo para actualizar sus datos o existencias.`)
      return
    }
    setGuardando(true)
    setError('')
    try {
      const resultado = editando
        ? await editarProducto({ ...producto, id: editando.id })
        : await agregarProducto(producto)
      if (resultado) { setError(resultado); setGuardando(false); return }
    } catch (error) {
      setError(`No se pudo guardar el artículo: ${error instanceof Error ? error.message : String(error)}`)
      setGuardando(false)
      return
    }
    setGuardando(false)
    setMensaje(`Se ${editando ? 'guardaron los cambios de' : 'agregó'} «${producto.nombre}».`)
    setAbierto(false)
  }
  const productosEnUso = productos.filter(p => !p.archivado)
  const productosArchivados = productos.filter(p => p.archivado)
  const visibles = productos.filter(p => filtroArchivo === 'activos' ? !p.archivado : filtroArchivo === 'archivados' ? p.archivado : true)
    .filter(p => normalizar(`${p.nombre} ${p.proveedor} ${p.unidad} ${p.categoria || 'Papelería'}`).includes(normalizar(buscar.trim())))
    .filter(p => filtroArea === 'Todas' || (p.categoria || 'Papelería') === filtroArea)
    .filter(p => filtro === 'todos' || (filtro === 'agotados' ? p.stock === 0 : p.stock > 0 && p.stock <= p.stockMinimo))
  const campo = (clave: Exclude<keyof typeof inicial, 'activo' | 'visibleSolicitudes'>, titulo: string, ayuda: string, tipo = 'text', requerido = true) => <label>
    {titulo}
    <input ref={clave === 'nombre' ? nombreRef : undefined} type={tipo} required={requerido}
      min={tipo === 'number' ? '0' : undefined} step={tipo === 'number' ? (clave.startsWith('precio') ? '0.01' : '1') : undefined}
      value={formulario[clave]} onChange={e => setFormulario(actual => ({ ...actual, [clave]: e.target.value }))}
      aria-describedby={`ayuda-${clave}`} />
    <small id={`ayuda-${clave}`}>{ayuda}</small>
  </label>

  return <section className="catalog-page">
    <header className="page-header">
      <div><h1>Inventario</h1><p>Controla existencias de papelería y materiales de uso interno.</p></div>
      <button className="gold" onClick={() => abrir()}>+ Agregar producto</button>
    </header>
    {mensaje && <div className="delivery-message exito" role="status">{mensaje}</div>}
    {errorEliminar && <div className="delivery-message error" role="alert">
      {errorEliminar}
      {productoParaArchivar !== null && <button className="catalog-delete" disabled={eliminando === productoParaArchivar} onClick={async () => {
        const id = productoParaArchivar
        setEliminando(id)
        const resultado = await archivarProducto(id, true)
        setEliminando(null)
        if (resultado) { setErrorEliminar(resultado); return }
        const producto = productos.find(item => item.id === id)
        setErrorEliminar(''); setProductoParaArchivar(null)
        setMensaje(`«${producto?.nombre || 'Producto'}» se retiró del uso. Su historial quedó conservado.`)
        setFiltroArchivo('activos')
      }}>{eliminando === productoParaArchivar ? 'Retirando…' : 'Retirar del uso y conservar historial'}</button>}
    </div>}
    <div className="authorization-summary">
      <div className="panel"><small>Productos en uso</small><b>{productosEnUso.length}</b></div>
      <div className="panel"><small>Productos con pocas existencias</small><b>{productosEnUso.filter(p => p.stock > 0 && p.stock <= p.stockMinimo).length}</b></div>
      <div className="panel"><small>Productos agotados</small><b>{productosEnUso.filter(p => p.stock === 0).length}</b></div>
    </div>
    {abierto && <form className="panel catalog-form" onSubmit={guardar}>
      <div className="catalog-form-heading"><h2>{editando ? `Editar: ${editando.nombre}` : 'Agregar un producto'}</h2>
        <button className="catalog-secondary" type="button" onClick={() => setAbierto(false)}>Cancelar</button>
      </div>
      <p>{esPapeleria ? 'Registra el artículo y su existencia. Agrega precios solo si los conoces; para venderlo en caja sí necesitarás indicar el precio de venta.' : 'Este material es de uso interno. Registra su existencia y agrega los datos de compra que tengas disponibles; no necesitas precio de venta.'}</p>
      <fieldset><legend>1. Identifica el artículo</legend><div className="catalog-fields">
        <label>Área<select value={formulario.categoria} onChange={e => { const categoria = e.target.value as CategoriaProducto; const esPapeleriaNueva = categoria === 'Papelería'; setFormulario(actual => ({ ...actual, categoria, activo: esPapeleriaNueva ? actual.activo : false, visibleSolicitudes: esPapeleriaNueva ? actual.visibleSolicitudes : false, precioVenta: esPapeleriaNueva ? actual.precioVenta : '' })) }}>{categorias.map(categoria => <option key={categoria}>{categoria}</option>)}</select><small>El área define si el artículo se ofrece para venta o solo se controla como inventario.</small></label>
        {campo('nombre', 'Nombre del producto', 'Ejemplo: Pegamento en barra de 20 g.')}
        {campo('unidad', 'Unidad de control', 'Ejemplo: pieza, caja, paquete o litro.')}
        {campo('proveedor', 'Proveedor (opcional)', 'Puedes agregarlo ahora o dejarlo sin registrar.', 'text', false)}
      </div></fieldset>
      <fieldset><legend>2. Controla las existencias</legend><div className="catalog-fields">
        {campo('stock', 'Cantidad actual', 'Cuenta según la unidad de control indicada.', 'number')}
        {campo('stockMinimo', 'Cantidad mínima para avisar', 'Al llegar a esta cantidad, aparecerá el aviso de pocas existencias.', 'number')}
      </div></fieldset>
      <fieldset><legend>3. {esPapeleria ? 'Datos de compra y venta (opcionales)' : 'Datos de compra (opcionales)'}</legend><div className="catalog-fields">
        {campo('precioCompra', 'Costo unitario de compra (MXN)', 'Opcional. Regístralo si conoces cuánto costó cada unidad.', 'number', false)}
        {esPapeleria && campo('precioVenta', 'Precio de venta (MXN)', 'Opcional para inventario. Necesario si quieres venderlo en caja.', 'number', false)}
      </div></fieldset>
      {esPapeleria ? <>
        <label className="catalog-active-toggle"><input type="checkbox" checked={formulario.activo} onChange={e => setFormulario(actual => ({ ...actual, activo: e.target.checked }))} /> Disponible en punto de venta <small>Para activarlo, indica un precio de venta mayor que cero.</small></label>
        <label className="catalog-active-toggle"><input type="checkbox" checked={formulario.visibleSolicitudes} onChange={e => setFormulario(actual => ({ ...actual, visibleSolicitudes: e.target.checked }))} /> Mostrar en solicitudes de papelería</label>
      </> : <div className="catalog-internal-note"><strong>Inventario de uso interno</strong><span>No aparecerá en el punto de venta ni en las solicitudes de papelería.</span></div>}
      {error && <div className="delivery-message error" role="alert">{error}</div>}
      <div className="catalog-form-actions"><button className="catalog-secondary" type="button" onClick={() => setAbierto(false)}>Cancelar</button>
        <button className="primary" type="submit" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Guardar producto'}</button></div>
    </form>}
    <section className="panel catalog-tools" aria-label="Buscar y filtrar productos">
      <label>Buscar producto<input type="search" placeholder="Escribe el nombre o proveedor…" value={buscar} onChange={e => setBuscar(e.target.value)} /></label>
      <label>Área<select value={filtroArea} onChange={e => setFiltroArea(e.target.value as 'Todas' | CategoriaProducto)}>
        <option value="Todas">Todas las áreas</option>{categorias.map(categoria => <option key={categoria} value={categoria}>{categoria}</option>)}
      </select></label>
      <label>Existencias<select value={filtro} onChange={e => setFiltro(e.target.value)}>
        <option value="todos">Todos los productos</option><option value="pocos">Con pocas existencias</option><option value="agotados">Agotados</option>
      </select></label>
      <p role="status">{visibles.length} de {filtroArchivo === 'activos' ? productosEnUso.length : filtroArchivo === 'archivados' ? productosArchivados.length : productos.length} productos</p>
    </section>
    {!visibles.length ? <div className="panel empty-products">
      <h2>{filtroArchivo === 'archivados' && !productosArchivados.length ? 'No hay productos retirados' : filtroArchivo === 'activos' && !productosEnUso.length ? 'No hay productos en uso' : productos.length ? 'No se encontraron productos' : 'Agrega tu primer artículo'}</h2>
      <p>{filtroArchivo === 'activos' && !productosEnUso.length ? 'Registra artículos de papelería, coffee break o mantenimiento para comenzar.' : productos.length ? 'Prueba con otro nombre o cambia los filtros.' : 'Registra artículos de papelería, coffee break o mantenimiento.'}</p>
      {productos.length > 0 && <button className="catalog-secondary" onClick={() => { setBuscar(''); setFiltro('todos'); setFiltroArea('Todas'); setFiltroArchivo('activos') }}>Ver todos los productos</button>}
    </div> : <div className="catalog-grid">{visibles.map(p => <article className="panel catalog-card" key={p.id}>
      <div className="catalog-card-heading"><h2>{p.nombre}</h2><span className={`status ${p.archivado ? 'inactivo' : p.categoria && p.categoria !== 'Papelería' ? 'interno' : !p.activo ? 'inactivo' : p.stock === 0 ? 'rechazada' : p.stock <= p.stockMinimo ? 'pendiente' : 'entregada'}`}>
        {p.archivado ? 'Retirado del uso' : p.categoria && p.categoria !== 'Papelería' ? 'Uso interno' : !p.activo ? 'Inactivo' : p.stock === 0 ? 'Agotado' : p.stock <= p.stockMinimo ? 'Pocas existencias' : 'Disponible'}
      </span></div>
      <p className="catalog-unit">Unidad de control: <strong>{p.unidad}</strong></p>
      <p className="catalog-unit">Categoría: <strong>{p.categoria || 'Papelería'}</strong></p>
      {(!p.categoria || p.categoria === 'Papelería') && <p className="catalog-unit">Solicitudes: <strong>{p.visibleSolicitudes ? 'Visible' : 'Oculto'}</strong></p>}
      <div className="catalog-quantity"><strong>{p.stock}</strong><span>en existencia</span></div>
      <p className="catalog-stock-note">Aviso cuando queden {p.stockMinimo} o menos.</p>
      {p.categoria && p.categoria !== 'Papelería' ? <dl className="catalog-prices catalog-prices-internal"><div><dt>Costo unitario de compra</dt><dd>{p.precioCompra > 0 ? dinero(p.precioCompra) : 'Sin registrar'}</dd></div></dl> : <dl className="catalog-prices"><div><dt>Precio de venta</dt><dd>{p.precioVenta > 0 ? dinero(p.precioVenta) : 'Sin registrar'}</dd></div><div><dt>Costo unitario de compra</dt><dd>{p.precioCompra > 0 ? dinero(p.precioCompra) : 'Sin registrar'}</dd></div></dl>}
      <p className="catalog-provider">Proveedor: {p.proveedor || 'Sin registrar'}</p>
      <div className="catalog-card-actions">
        <button className="primary" onClick={() => abrir(p)} aria-label={`Editar ${p.nombre}`}>Editar producto</button>
        {p.archivado && <button className="catalog-secondary" onClick={async () => {
          setErrorEliminar(''); setEliminando(p.id)
          const resultado = await archivarProducto(p.id, false)
          setEliminando(null)
          if (resultado) { setErrorEliminar(resultado); return }
            setMensaje(`«${p.nombre}» volvió al inventario. Edita el producto si también quieres habilitarlo para venta o solicitudes.`)
            setFiltroArchivo('activos')
        }} disabled={eliminando === p.id}>{eliminando === p.id ? 'Restaurando…' : 'Restaurar producto'}</button>}
        {!p.archivado && <button className="catalog-delete" aria-label={`Eliminar ${p.nombre}`} disabled={eliminando === p.id} onClick={async () => {
          if (!window.confirm(`¿Eliminar definitivamente «${p.nombre}»? No se podrá recuperar. Las ventas y movimientos anteriores se conservarán en el historial, pero dejarán de estar vinculados al producto.`)) return
          setErrorEliminar(''); setProductoParaArchivar(null); setMensaje(''); setEliminando(p.id)
          try {
            const resultado = await eliminarProducto(p.id)
            if (resultado) {
              setErrorEliminar(resultado)
              if (resultado.includes('movimientos de inventario asociados')) setProductoParaArchivar(p.id)
              return
            }
            setMensaje(`Se eliminó «${p.nombre}».`)
            if (editando?.id === p.id) setAbierto(false)
          } catch (error) {
            setErrorEliminar(`No se pudo eliminar «${p.nombre}»: ${error instanceof Error ? error.message : String(error)}`)
          } finally {
            setEliminando(null)
          }
        }}>{eliminando === p.id ? 'Eliminando…' : 'Eliminar producto'}</button>}
      </div>
    </article>)}</div>}
  </section>
}
