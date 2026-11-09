import { createServer } from 'node:http'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const file = resolve('data/solicitudes.json')
let solicitudes = []
try { solicitudes = JSON.parse(await readFile(file, 'utf8')) } catch {}
const guardar = async () => {
  const { mkdir } = await import('node:fs/promises')
  await mkdir(resolve('data'), { recursive: true })
  await writeFile(file, JSON.stringify(solicitudes, null, 2))
}
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  if (path === '/' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end('<!doctype html><meta charset="utf-8"><title>API de Papelería</title><main style="font:16px system-ui;max-width:680px;margin:10vh auto;padding:24px"><h1>API de Papelería activa</h1><p>Este puerto solo comparte datos entre las aplicaciones.</p><p>Abre las aplicaciones de Vite:</p><ul><li><a href="http://localhost:5174">Solicitante</a></li><li><a href="http://localhost:5173">Director</a></li><li><a href="http://localhost:5175">Cajero</a></li></ul></main>')
    return
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') { res.writeHead(204).end(); return }
  if (path === '/api/solicitudes' && req.method === 'GET') { res.end(JSON.stringify(solicitudes)); return }
  let body = ''
  for await (const chunk of req) body += chunk
  try {
    if (path === '/api/solicitudes' && req.method === 'POST') {
      const solicitud = JSON.parse(body)
      solicitudes.unshift(solicitud)
      await guardar()
      res.writeHead(201).end(JSON.stringify(solicitud)); return
    }
    const match = path.match(/^\/api\/solicitudes\/([^/]+)$/)
    if (match && req.method === 'PATCH') {
      const cambios = JSON.parse(body)
      const i = solicitudes.findIndex(s => s.id === decodeURIComponent(match[1]))
      if (i < 0) { res.writeHead(404).end(JSON.stringify({ error: 'Solicitud no encontrada' })); return }
      solicitudes[i] = { ...solicitudes[i], ...cambios }
      await guardar()
      res.end(JSON.stringify(solicitudes[i])); return
    }
    res.writeHead(404).end(JSON.stringify({ error: 'Ruta no encontrada' }))
  } catch { res.writeHead(400).end(JSON.stringify({ error: 'Solicitud inválida' })) }
})
server.listen(3001, '0.0.0.0', () => console.log('API de papelería disponible en http://localhost:3001'))
