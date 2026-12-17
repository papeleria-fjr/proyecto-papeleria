import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import Productos from './pages/Productos'
import type { ReactNode } from 'react'

import { Login } from './pages/Login'
import { Layout } from './components/Layout'
import { Solicitudes } from './pages/Solicitudes'
import { Reportes } from './pages/Reportes'
import { enviarAvisoSolicitud } from './lib/emailjs'
import {
  Proveedores,
  Usuarios,
} from './pages/Directorios'

import type {
  Producto,
  Proveedor,
  Rol,
  Solicitud,
  SolicitudCoffeeBreak,
  SolicitudMantenimiento,
  SeccionDirector,
  Usuario,
  VentaReporte,
  VistaAdmin,
} from './types'

const estadoSolicitudUI: Record<string, Solicitud['estatus']> = {
  Pendiente: 'Pendiente', Aprobado: 'Autorizada', Rechazado: 'Rechazada',
  Preparando: 'Preparando', Listo: 'Listo para entregar', Entregado: 'Entregado',
}

// Mantener el mismo conjunto de cuentas que se muestra en Gestión de usuarios.
const rolesAdministrables: Rol[] = ['requester', 'director', 'cashier', 'user_manager', 'admin']

export default function App() {
  const [rol, setRol] = useState<Rol | null>(null)
  const [usuarioActualId, setUsuarioActualId] = useState('')
  const [seccionDirectorActual, setSeccionDirectorActual] = useState<SeccionDirector | null>(null)
  const [authCargando, setAuthCargando] = useState(true)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    if (!supabase) { setAuthCargando(false); setAuthError('Configura Supabase en el .env.local principal.'); return }
    let activa = true
    const cargarPerfil = async (session: Session | null) => {
      if (!session) { if (activa) { setRol(null); setUsuarioActualId(''); setSeccionDirectorActual(null); setAuthCargando(false) } return }
      const { data, error } = await supabase.from('profiles').select('role,activo,seccion_director').eq('user_id', session.user.id).maybeSingle()
      if (!activa) return
      if (error || !data || !data.activo || !['admin','director'].includes(data.role)) {
        setRol(null); setUsuarioActualId(''); setSeccionDirectorActual(null); setAuthCargando(false)
        setAuthError(error
          ? `No se pudo consultar tu perfil: ${error.message}`
          : !data
            ? 'La cuenta inició sesión, pero no tiene un perfil en public.profiles. Pide a Administración que la registre.'
            : !data.activo
              ? 'Tu cuenta está inactiva. Pide a Administración que active el acceso.'
              : `El rol asignado (${data.role}) no permite entrar al sistema integrado. Se requiere Administrador o Director.`)
        await supabase.auth.signOut()
        return
      }
      const nextRole=data.role as Rol
      const seccionPerfil = nextRole === 'director' ? data.seccion_director as SeccionDirector | null : null
      if (nextRole === 'director' && !seccionPerfil) {
        setRol(null); setUsuarioActualId(''); setSeccionDirectorActual(null); setAuthCargando(false)
        setAuthError('Tu cuenta de Dirección aún no tiene una sección asignada. Pide a Administración que seleccione Kínder, Primaria, Secundaria o Preparatoria en Usuarios.')
        await supabase.auth.signOut()
        return
      }
      setRol(nextRole)
      setUsuarioActualId(session.user.id)
      setSeccionDirectorActual(seccionPerfil)
      setVista(nextRole==='admin'?'productos':'solicitudes')
      setAuthError(''); setAuthCargando(false)
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { window.setTimeout(() => void cargarPerfil(session), 0) })
    void supabase.auth.getSession().then(({ data }) => cargarPerfil(data.session))
    return () => { activa = false; subscription.unsubscribe() }
  }, [])

  const [vista, setVista] = useState<VistaAdmin>('productos')

  const [productos, setProductos] = useState<Producto[]>([])

  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([])

  const [solicitudesCoffeeBreak, setSolicitudesCoffeeBreak] = useState<SolicitudCoffeeBreak[]>([])
  const [solicitudesMantenimiento, setSolicitudesMantenimiento] = useState<SolicitudMantenimiento[]>([])
  const [ventasReporte, setVentasReporte] = useState<VentaReporte[]>([])
  const [errorVentasReporte, setErrorVentasReporte] = useState('')
  const [errorSolicitudes, setErrorSolicitudes] = useState('')
  const [mensajeAviso, setMensajeAviso] = useState<{ tipo: 'error' | 'exito'; texto: string } | null>(null)

  useEffect(() => {
    if (!supabase || !rol) return
    let activa=true
    const cargar=async()=>{
      const {data,error}=await supabase.from('productos').select('id,nombre,unidad,precio_compra,precio_venta,existencia,existencia_minima,proveedor,categoria,activo,archivado,visible_solicitudes').order('nombre')
      if(!activa)return
      if(error){setErrorSolicitudes(`No se pudo cargar el inventario: ${error.message}`);return}
      setProductos((data||[]).map((p:any)=>({id:Number(p.id),nombre:p.nombre,unidad:p.unidad,precioCompra:Number(p.precio_compra),precioVenta:Number(p.precio_venta),stock:Number(p.existencia),stockMinimo:Number(p.existencia_minima),activo:Boolean(p.activo),archivado:Boolean(p.archivado),visibleSolicitudes:Boolean(p.visible_solicitudes),proveedor:p.proveedor,categoria:p.categoria})))
    }
    void cargar()
    const channel=supabase.channel('integrado-productos').on('postgres_changes',{event:'*',schema:'public',table:'productos'},()=>void cargar()).subscribe()
    return()=>{activa=false;void supabase.removeChannel(channel)}
  },[rol])

  useEffect(() => {
    if (!supabase || !rol) return
    let activa = true
    const cargar = async () => {
      const { data, error } = await supabase.from('solicitudes').select('id,folio,solicitante_nombre,solicitante_correo,seccion,materiales,estado,datos_extra,creado_en,autorizado_por').eq('tipo','papeleria').order('creado_en',{ascending:false})
      if (!activa) return
      if (error) { setErrorSolicitudes(error.message); return }
      const registros:Solicitud[]=(data||[]).map((row:any)=>{
        const materiales=Array.isArray(row.materiales)?row.materiales:[]
        const fechaIso=row.datos_extra?.fecha_solicitud||row.creado_en
        return {id:row.id,folio:row.folio,materiales,seccion:row.seccion,producto:materiales[0]?.producto||'Solicitud de papelería',cantidad:materiales.reduce((n:number,m:any)=>n+Number(m.cantidad||0),0),solicitante:row.solicitante_nombre,correo:row.solicitante_correo,estatus:estadoSolicitudUI[row.estado]||'Pendiente',fecha:fechaIso,entregado:row.estado==='Entregado'?materiales.reduce((n:number,m:any)=>n+Number(m.cantidad||0),0):0}
      })
      setSolicitudes(registros);setErrorSolicitudes('')
    }
    void cargar()
    const canal=supabase.channel('integrado-papeleria').on('postgres_changes',{event:'*',schema:'public',table:'solicitudes',filter:'tipo=eq.papeleria'},()=>void cargar()).subscribe()
    const respaldo=window.setInterval(()=>void cargar(),30000)
    return()=>{activa=false;window.clearInterval(respaldo);void supabase.removeChannel(canal)}
  },[rol])

  useEffect(() => {
    if (!supabase || !rol) return
    let activa = true
    const cargar = async () => {
      try {
        const { data, error } = await supabase.from('solicitudes').select('id,folio,solicitante_nombre,solicitante_correo,seccion,materiales,datos_extra,estado,creado_en').eq('tipo','coffee_break').order('creado_en',{ascending:false})
        if (error) throw error
        if (activa) setSolicitudesCoffeeBreak((data||[]).map((row:any)=>({id:row.folio,solicitudId:row.id,correo:row.solicitante_correo,fecha:row.datos_extra?.fecha||row.creado_en.slice(0,10),seccion:row.seccion,evento:row.datos_extra?.evento||'',productosSolicitados:row.datos_extra?.productos_solicitados||'',personas:Number(row.datos_extra?.personas||0),lugar:row.datos_extra?.lugar||'',hora:row.datos_extra?.hora||'',solicitante:row.solicitante_nombre,descripcion:row.datos_extra?.descripcion||'',materiales:Array.isArray(row.materiales)?row.materiales:[],recibidoEn:row.creado_en,estatus:estadoSolicitudUI[row.estado]||'Pendiente'})))
        if (activa) setErrorSolicitudes('')
      } catch (error) { if (activa) setErrorSolicitudes(error instanceof Error?error.message:'No se pudieron cargar solicitudes de Coffee Break.') }
    }
    void cargar()
    const canal=supabase.channel('integrado-coffee-break').on('postgres_changes',{event:'*',schema:'public',table:'solicitudes',filter:'tipo=eq.coffee_break'},()=>void cargar()).subscribe()
    const intervalo = window.setInterval(() => void cargar(), 30000)
    return () => { activa = false; window.clearInterval(intervalo); void supabase.removeChannel(canal) }
  }, [rol])

  useEffect(() => {
    if (!supabase || rol !== 'admin') {
      setVentasReporte([])
      setErrorVentasReporte('')
      return
    }
    let activa = true
    const cargarVentas = async () => {
      const filas: any[] = []
      let desde = 0
      while (activa) {
        const { data, error } = await supabase
          .from('ventas')
          .select('folio,persona,total,recibido,cambio,creado_en,venta_items(nombre_producto,cantidad,precio_unitario)')
          .order('creado_en', { ascending: false })
          .range(desde, desde + 499)
        if (!activa) return
        if (error) {
          setErrorVentasReporte(`No se pudo cargar el reporte de ventas: ${error.message}`)
          return
        }
        const pagina = data || []
        filas.push(...pagina)
        if (pagina.length < 500) break
        desde += 500
      }
      if (!activa) return
      const ventas: VentaReporte[] = filas.map((venta: any) => ({
        folio: venta.folio,
        fecha: venta.creado_en,
        comprador: venta.persona || 'No especificado',
        total: Number(venta.total),
        recibido: Number(venta.recibido),
        cambio: Number(venta.cambio),
        materiales: (venta.venta_items || []).map((item: any) => ({
          producto: item.nombre_producto,
          cantidad: Number(item.cantidad),
          precio: Number(item.precio_unitario),
        })),
      }))
      setVentasReporte(ventas)
      setErrorVentasReporte('')
    }
    void cargarVentas()
    const canal = supabase.channel('integrado-reporte-ventas')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ventas' }, () => void cargarVentas())
      .subscribe()
    const intervalo = window.setInterval(() => void cargarVentas(), 30000)
    return () => {
      activa = false
      window.clearInterval(intervalo)
      void supabase?.removeChannel(canal)
    }
  }, [rol])

  useEffect(() => {
    if (!supabase || !rol) return
    let activa = true
    const cargar = async () => {
      try {
        const { data, error } = await supabase.from('solicitudes').select('id,folio,solicitante_nombre,solicitante_correo,seccion,datos_extra,estado,creado_en').eq('tipo','mantenimiento').order('creado_en',{ascending:false})
        if (error) throw error
        if (activa) setSolicitudesMantenimiento((data||[]).map((row:any)=>({id:row.folio,solicitudId:row.id,correo:row.solicitante_correo,fecha:row.datos_extra?.fecha||row.creado_en.slice(0,10),seccion:row.seccion,lugar:row.datos_extra?.lugar||'',solicitante:row.solicitante_nombre,descripcion:row.datos_extra?.descripcion||'',recibidoEn:row.creado_en,estatus:estadoSolicitudUI[row.estado]||'Pendiente'})))
        if (activa) setErrorSolicitudes('')
      } catch (error) { if (activa) setErrorSolicitudes(error instanceof Error?error.message:'No se pudieron cargar solicitudes de mantenimiento.') }
    }
    void cargar()
    const canal=supabase.channel('integrado-mantenimiento').on('postgres_changes',{event:'*',schema:'public',table:'solicitudes',filter:'tipo=eq.mantenimiento'},()=>void cargar()).subscribe()
    const intervalo = window.setInterval(() => void cargar(), 30000)
    return () => { activa = false; window.clearInterval(intervalo); void supabase.removeChannel(canal) }
  }, [rol])

  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [recargaUsuarios, setRecargaUsuarios] = useState(0)

  const [proveedores, setProveedores] = useState<Proveedor[]>([])

  useEffect(()=>{
    if(!supabase||rol!=='admin')return
    let activa=true
    const cargar=async()=>{const {data,error}=await supabase.from('profiles').select('user_id,nombre,correo,role,activo,seccion_director').in('role',rolesAdministrables).order('nombre');if(!activa)return;if(error){setErrorSolicitudes(`No se pudo cargar el personal: ${error.message}`);return}setUsuarios((data||[]).map((u:any)=>({id:u.user_id,nombre:u.nombre,correo:u.correo,rol:u.role,seccionDirector:u.seccion_director||null,estatus:u.activo?'Activo':'Inactivo'})))}
    void cargar();const channel=supabase.channel('integrado-perfiles').on('postgres_changes',{event:'*',schema:'public',table:'profiles'},()=>void cargar()).subscribe();return()=>{activa=false;void supabase.removeChannel(channel)}
  },[rol,recargaUsuarios])

  useEffect(()=>{
    if(!supabase||rol!=='admin')return
    let activa=true
    const cargar=async()=>{const {data,error}=await supabase.from('proveedores').select('id,nombre,contacto').eq('activo',true).order('nombre');if(!activa)return;if(error){setErrorSolicitudes(`No se pudieron cargar proveedores: ${error.message}`);return}setProveedores((data||[]).map((p:any)=>({id:Number(p.id),nombre:p.nombre,contacto:p.contacto})))}
    void cargar();const channel=supabase.channel('integrado-proveedores').on('postgres_changes',{event:'*',schema:'public',table:'proveedores'},()=>void cargar()).subscribe();return()=>{activa=false;void supabase.removeChannel(channel)}
  },[rol])

  const agregarProducto = async (producto: Omit<Producto, 'id'>): Promise<string | null> => {
    if(!supabase)return 'No hay conexión con Supabase.'
    const {data,error}=await supabase.from('productos').insert({nombre:producto.nombre,unidad:producto.unidad,proveedor:producto.proveedor,categoria:producto.categoria||'Papelería',precio_compra:producto.precioCompra,precio_venta:producto.precioVenta,existencia_minima:producto.stockMinimo,descripcion:'',activo:producto.activo,visible_solicitudes:producto.visibleSolicitudes}).select('id,nombre,precio_compra,precio_venta,existencia_minima,proveedor,categoria,activo,visible_solicitudes').single()
    if(error)return error.code==='23505'?'Ya existe un artículo con ese nombre. Busca el artículo en el inventario y edítalo para actualizarlo.':`No se pudo guardar el producto: ${error.message}`
    if(producto.stock>0){
      const stock=await supabase.rpc('ajustar_existencia',{p_producto_id:data.id,p_cantidad:producto.stock,p_motivo:'Existencia inicial al crear el producto'})
      if(stock.error){
        const creado:Producto={id:Number(data.id),nombre:data.nombre,unidad:producto.unidad,precioCompra:Number(data.precio_compra),precioVenta:Number(data.precio_venta),stock:0,stockMinimo:Number(data.existencia_minima),activo:Boolean(data.activo),visibleSolicitudes:Boolean(data.visible_solicitudes),proveedor:data.proveedor,categoria:data.categoria}
        setProductos(actuales=>[creado,...actuales.filter(actual=>actual.id!==creado.id)])
        return `El artículo se creó, pero no se pudo registrar la existencia inicial: ${stock.error.message}. Ya está en la lista; edítalo para ajustar la cantidad.`
      }
    }
    const nuevo:Producto={id:Number(data.id),nombre:data.nombre,unidad:producto.unidad,precioCompra:Number(data.precio_compra),precioVenta:Number(data.precio_venta),stock:producto.stock,stockMinimo:Number(data.existencia_minima),activo:Boolean(data.activo),visibleSolicitudes:Boolean(data.visible_solicitudes),proveedor:data.proveedor,categoria:data.categoria}
    setProductos(actuales=>[nuevo,...actuales.filter(actual=>actual.id!==nuevo.id)]);setErrorSolicitudes('');return null
  }

  const editarProducto = async (productoActualizado: Producto): Promise<string | null> => {
    if(!supabase)return 'No hay conexión con Supabase.'
    const anterior=productos.find(p=>p.id===productoActualizado.id)
    if(!anterior)return 'No se encontró el artículo que intentas editar.'
    if(productoActualizado.activo&&productoActualizado.precioVenta<=0)return 'Para vender este artículo, indica un precio mayor que cero.'
    const {data,error}=await supabase.from('productos').update({nombre:productoActualizado.nombre,unidad:productoActualizado.unidad,proveedor:productoActualizado.proveedor,categoria:productoActualizado.categoria||'Papelería',precio_compra:productoActualizado.precioCompra,precio_venta:productoActualizado.precioVenta,existencia_minima:productoActualizado.stockMinimo,descripcion:'',activo:productoActualizado.activo,visible_solicitudes:productoActualizado.visibleSolicitudes}).eq('id',productoActualizado.id).select('id,nombre,precio_compra,precio_venta,existencia,existencia_minima,proveedor,categoria,activo,visible_solicitudes').single()
    if(error)return error.code==='23505'?'Ya existe otro artículo con ese nombre. Cambia el nombre para guardar los cambios.':`No se pudieron guardar los cambios: ${error.message}`
    const diferencia=productoActualizado.stock-anterior.stock
    let stockFinal=anterior.stock
    if(diferencia!==0){
      const ajuste=await supabase.rpc('ajustar_existencia',{p_producto_id:productoActualizado.id,p_cantidad:diferencia,p_motivo:'Ajuste de existencia desde el catálogo'})
      if(ajuste.error){
        setProductos(actuales=>actuales.map(p=>p.id===productoActualizado.id?{...productoActualizado,stock:anterior.stock}:p))
        return `Se guardaron los datos, pero no se pudo ajustar la existencia: ${ajuste.error.message}`
      }
      stockFinal=Number((ajuste.data as any).existencia)
    }
    setProductos(actuales=>actuales.map(p=>p.id===productoActualizado.id?{...productoActualizado,activo:Boolean(data.activo),visibleSolicitudes:Boolean(data.visible_solicitudes),stock:stockFinal}:p));setErrorSolicitudes('');return null
  }

  const eliminarProducto = async (id: number): Promise<string | null> => {
    if(!supabase)return 'No hay conexión con Supabase.'
    const {error}=await supabase.from('productos').delete().eq('id',id)
    if(error){
      if(error.code==='23503')return 'No se pudo eliminar porque todavía existe otra relación que depende de este producto. Revisa que la migración 202612150001_allow_product_deletion_keep_history.sql esté aplicada en Supabase.'
      return `No se pudo eliminar el producto: ${error.message}`
    }
    setProductos(actuales=>actuales.filter(producto=>producto.id!==id));setErrorSolicitudes('');return null
  }

  const archivarProducto = async (id: number, archivado: boolean): Promise<string | null> => {
    if(!supabase)return 'No hay conexión con Supabase.'
    const cambios = archivado
      ? {archivado:true,activo:false,visible_solicitudes:false}
      : {archivado:false}
    const {data,error}=await supabase.from('productos').update(cambios).eq('id',id).select('id,archivado').maybeSingle()
    if(error){
      if(error.code==='42501')return 'Supabase aún no permite actualizar la columna archivado. Ejecuta la migración 202611260001_grant_product_archive_permission.sql en el SQL Editor y confirma que tu cuenta tenga rol admin.'
      return `No se pudo ${archivado?'retirar':'restaurar'} el producto: ${error.message}`
    }
    if(!data)return 'Supabase no modificó el producto. Verifica que tu cuenta tenga rol admin y vuelve a iniciar sesión.'
    setProductos(actuales=>actuales.map(producto=>producto.id===id?{...producto,...cambios}:producto))
    return null
  }

  const leerErrorFuncion = async (error: any, operacion: string) => {
    const contexto=error?.context
    if(contexto && typeof contexto.json==='function'){
      try{const cuerpo=await contexto.json();if(typeof cuerpo.error==='string')return cuerpo.error}catch{/* Mostrar el error general. */}
    }
    return `${operacion}: ${error?.message || 'error desconocido'}`
  }

  const editarUsuario = async (usuarioActualizado: Usuario): Promise<string | null> => {
    if(!supabase)return 'No hay conexión con Supabase.'
    const {data,error}=await supabase.functions.invoke('gestion-usuarios',{body:{action:'update',userId:usuarioActualizado.id,nombre:usuarioActualizado.nombre,email:usuarioActualizado.correo,role:usuarioActualizado.rol,seccionDirector:usuarioActualizado.seccionDirector}})
    if(error)return leerErrorFuncion(error,'No se pudo actualizar la cuenta')
    if(data?.error)return String(data.error)
    if(!data?.user?.id)return 'Supabase no devolvió la cuenta actualizada.'
    const actualizada:Usuario={id:data.user.id,nombre:data.user.nombre,correo:data.user.correo,rol:data.user.rol,seccionDirector:data.user.seccionDirector||null,estatus:data.user.estatus}
    setUsuarios(actuales=>actuales.map(usuario=>usuario.id===actualizada.id?actualizada:usuario))
    return null
  }

  const cambiarEstadoUsuario = async (id: string, activo: boolean): Promise<string | null> => {
    if(!supabase)return 'No hay conexión con Supabase.'
    const {data,error}=await supabase.functions.invoke('gestion-usuarios',{body:{action:'set_active',userId:id,activo}})
    if(error)return leerErrorFuncion(error,'No se pudo cambiar el acceso')
    if(data?.error)return String(data.error)
    setUsuarios(actuales=>actuales.map(usuario=>usuario.id===id?{...usuario,estatus:activo?'Activo':'Inactivo'}:usuario))
    return null
  }

  const crearUsuario = async (cuenta: { nombre: string; correo: string; contrasena: string; rol: Rol; seccionDirector?: SeccionDirector | null }): Promise<string | null> => {
    if(!supabase)return 'No hay conexión con Supabase.'
    const {data,error}=await supabase.functions.invoke('gestion-usuarios',{body:{action:'create',nombre:cuenta.nombre,email:cuenta.correo,password:cuenta.contrasena,role:cuenta.rol,seccionDirector:cuenta.seccionDirector}})
    if(error){
      const contexto=(error as any).context
      if(contexto && typeof contexto.json==='function'){
        try{const cuerpo=await contexto.json();if(typeof cuerpo.error==='string')return cuerpo.error}catch{/* Mostrar el error general. */}
      }
      return `No se pudo crear el usuario: ${error.message}`
    }
    if(data?.error)return String(data.error)
    if(!data?.user?.id)return 'Supabase no devolvió la cuenta creada.'
    const nuevo:Usuario={id:data.user.id,nombre:data.user.nombre,correo:data.user.correo,rol:data.user.rol,seccionDirector:data.user.seccionDirector||null,estatus:'Activo'}
    setUsuarios(actuales=>[nuevo,...actuales.filter(usuario=>usuario.id!==nuevo.id)])
    return null
  }

  const eliminarUsuario = async (id: string): Promise<string | null> => {
    if(!supabase)return 'No hay una conexión activa con Supabase.'
    try {
      const {data,error}=await supabase.functions.invoke('gestion-usuarios',{body:{action:'delete',userId:id}})
      if(error){
        const contexto=(error as any).context
        if(contexto && typeof contexto.json==='function'){
          try{const cuerpo=await contexto.json();if(typeof cuerpo.error==='string')return cuerpo.error}catch{/* Mostrar el error general si la respuesta no es JSON. */}
        }
        return `No se pudo eliminar la cuenta: ${error.message}`
      }
      if(data?.error)return String(data.error)
      setUsuarios(actuales=>actuales.filter(usuario=>usuario.id!==id))
      return null
    } catch (error) {
      const mensaje=error instanceof Error?error.message:String(error)
      if(/load failed|failed to fetch|networkerror|fetch failed/i.test(mensaje))return 'No se pudo conectar con Supabase. Revisa tu conexión y vuelve a intentarlo.'
      return `No se pudo eliminar la cuenta: ${mensaje}`
    }
  }

  const agregarProveedor = async (proveedor: Proveedor) => {
    if(!supabase)return
    const {data,error}=await supabase.from('proveedores').insert({nombre:proveedor.nombre,contacto:proveedor.contacto}).select('id,nombre,contacto').single()
    if(error){setErrorSolicitudes(`No se pudo guardar el proveedor: ${error.message}`);return}
    setProveedores(actuales=>[...actuales,{...data,id:Number(data.id)}]);setErrorSolicitudes('')
  }

  const editarProveedor = async (proveedorActualizado: Proveedor) => {
    if(!supabase)return
    const {error}=await supabase.from('proveedores').update({nombre:proveedorActualizado.nombre,contacto:proveedorActualizado.contacto}).eq('id',proveedorActualizado.id)
    if(error){setErrorSolicitudes(`No se pudo actualizar el proveedor: ${error.message}`);return}
    setProveedores(actuales=>actuales.map(p=>p.id===proveedorActualizado.id?proveedorActualizado:p));setErrorSolicitudes('')
  }

  const eliminarProveedor = async (id: number) => {
    if(!supabase)return
    const {error}=await supabase.from('proveedores').update({activo:false}).eq('id',id)
    if(error){setErrorSolicitudes(`No se pudo retirar el proveedor: ${error.message}`);return}
    setProveedores(actuales=>actuales.filter(proveedor=>proveedor.id!==id));setErrorSolicitudes('')
  }

  const actualizarSolicitud = async (id: string, estatus: Solicitud['estatus']) => {
    const estadoDb:Record<Solicitud['estatus'],string>={Pendiente:'Pendiente',Autorizada:'Aprobado',Preparando:'Preparando','Listo para entregar':'Listo',Entregado:'Entregado',Rechazada:'Rechazado'}
    if(!supabase)return
    setMensajeAviso(null)
    const {error}=await supabase.rpc('cambiar_estado_solicitud',{p_solicitud_id:id,p_estado_nuevo:estadoDb[estatus]})
    if(error){setMensajeAviso({tipo:'error',texto:`No se pudo actualizar la solicitud: ${error.message}`});return}
    setErrorSolicitudes('')
    if (estatus === 'Autorizada') {
      const coffee = solicitudesCoffeeBreak.find(s => s.solicitudId === id)
      const mantenimiento = solicitudesMantenimiento.find(s => s.solicitudId === id)
      const solicitud = coffee || mantenimiento
      if (solicitud) {
        const materiales = coffee
          ? [`Evento: ${coffee.evento || 'Coffee Break'}`, `Fecha: ${coffee.fecha}`, `Personas: ${coffee.personas}`, `Lugar y hora: ${coffee.lugar} · ${coffee.hora}`, `Material solicitado: ${coffee.productosSolicitados || coffee.materiales.map(m => `${m.cantidad} × ${m.producto}`).join(', ')}`].join('\n')
          : [`Lugar: ${mantenimiento!.lugar}`, `Fecha del reporte: ${mantenimiento!.fecha}`, `Detalle: ${mantenimiento!.descripcion}`].join('\n')
        const tipo = coffee ? 'Coffee Break' : 'Mantenimiento'
        try {
          await enviarAvisoSolicitud({
            email: solicitud.correo,
            nombre: solicitud.solicitante,
            folio: solicitud.id,
            materiales,
            mensaje: `Tu solicitud de ${tipo} fue autorizada. El material requerido está listo.`,
          })
          setMensajeAviso({tipo:'exito',texto:`Se autorizó la solicitud y se avisó a ${solicitud.correo}.`})
        } catch (error) {
          setMensajeAviso({tipo:'error',texto:`La solicitud quedó autorizada, pero no se pudo enviar el correo a ${solicitud.correo}: ${error instanceof Error ? error.message : 'Error de envío.'} Puedes abrir el detalle y usar “Reenviar aviso”.`})
        }
      }
    }
  }

  const reenviarAviso = async (id: string) => {
    const coffee = solicitudesCoffeeBreak.find(s => s.solicitudId === id)
    const mantenimiento = solicitudesMantenimiento.find(s => s.solicitudId === id)
    const solicitud = coffee || mantenimiento
    if (!solicitud) return
    const materiales = coffee
      ? [`Evento: ${coffee.evento || 'Coffee Break'}`, `Fecha: ${coffee.fecha}`, `Personas: ${coffee.personas}`, `Lugar y hora: ${coffee.lugar} · ${coffee.hora}`, `Material solicitado: ${coffee.productosSolicitados || coffee.materiales.map(m => `${m.cantidad} × ${m.producto}`).join(', ')}`].join('\n')
      : [`Lugar: ${mantenimiento!.lugar}`, `Fecha del reporte: ${mantenimiento!.fecha}`, `Detalle: ${mantenimiento!.descripcion}`].join('\n')
    try {
      await enviarAvisoSolicitud({ email: solicitud.correo, nombre: solicitud.solicitante, folio: solicitud.id, materiales, mensaje: `Tu solicitud de ${coffee ? 'Coffee Break' : 'Mantenimiento'} fue autorizada. El material requerido está listo.` })
      setMensajeAviso({tipo:'exito',texto:`Se reenvió el aviso a ${solicitud.correo}.`})
    } catch (error) {
      setMensajeAviso({tipo:'error',texto:`No se pudo enviar el aviso a ${solicitud.correo}: ${error instanceof Error ? error.message : 'Error de envío.'}`})
    }
  }
  const iniciarSesion = async (email: string, password: string) => {
    setAuthError('')
    if (!supabase) { setAuthError('Configura Supabase en el .env.local principal.'); return }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setAuthError('No se pudo iniciar sesión. Verifica el correo y la contraseña de tu cuenta.')
  }

    if (!rol) return <Login entrar={iniciarSesion} error={authError} cargando={authCargando} />

  let contenido: ReactNode = null

  {
    switch (vista) {
      case 'productos':
        contenido = (
          <Productos
            productos={productos}
            agregarProducto={agregarProducto}
            editarProducto={editarProducto}
            eliminarProducto={eliminarProducto}
            archivarProducto={archivarProducto}
          />
        )
        break

      case 'solicitudes':
        contenido = (
          <Solicitudes solicitudes={solicitudes} solicitudesCoffeeBreak={solicitudesCoffeeBreak} solicitudesMantenimiento={solicitudesMantenimiento} seccionDirector={rol === 'director' ? seccionDirectorActual : null} revisar={actualizarSolicitud} reenviarAviso={reenviarAviso} />
        )
        break

      case 'reportes':
        contenido = (
          <Reportes solicitudes={solicitudes} solicitudesCoffeeBreak={solicitudesCoffeeBreak} solicitudesMantenimiento={solicitudesMantenimiento} ventas={rol === 'admin' ? ventasReporte : []} errorVentas={rol === 'admin' ? errorVentasReporte : ''} puedeVerVentas={rol === 'admin'} />
        )
        break

      case 'usuarios':
        contenido = (
          <Usuarios
            usuarios={usuarios}
            usuarioActualId={usuarioActualId}
            crear={crearUsuario}
            editar={editarUsuario}
            cambiarEstado={cambiarEstadoUsuario}
            eliminar={eliminarUsuario}
            recargar={()=>setRecargaUsuarios(x=>x+1)}
          />
        )
        break

      case 'proveedores':
        contenido = (
          <Proveedores
            proveedores={proveedores}
            agregar={agregarProveedor}
            editar={editarProveedor}
            eliminar={eliminarProveedor}
          />
        )
        break

      default:
        contenido = (
          <Productos
            productos={productos}
            agregarProducto={agregarProducto}
            editarProducto={editarProducto}
            eliminarProducto={eliminarProducto}
            archivarProducto={archivarProducto}
          />
        )
    }
  }

  return (
    <Layout
      rol={rol}
      vista={vista}
      cambiar={nuevaVista =>
        setVista(nuevaVista)
      }
      salir={() => { void supabase?.auth.signOut(); setRol(null); setVista('productos') }}
    >
      {errorSolicitudes && <div className="delivery-message error" role="alert">No se pudieron sincronizar solicitudes: {errorSolicitudes}</div>}
      {mensajeAviso && <div className={`delivery-message ${mensajeAviso.tipo}`} role={mensajeAviso.tipo === 'error' ? 'alert' : 'status'}>{mensajeAviso.texto}</div>}
      {contenido}
    </Layout>
  )
}
