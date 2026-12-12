import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import './build.mjs'

const root = fileURLToPath(new URL('./dist', import.meta.url))
const gallery = resolve(root, '../../room-review')
const mime = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
}
const host = process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 4173)
createServer(async (req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    if (path === '/flight' || path === '/room') {
      res.writeHead(302, { Location: path === '/flight' ? '/?stop=flight' : '/room/' }).end()
      return
    }
    const isGallery = path.startsWith('/room/')
    const base = isGallery ? gallery : root
    const asset = isGallery ? path.slice('/room'.length) : path
    const file = resolve(base, '.' + (asset === '/' ? '/index.html' : asset))
    if (!file.startsWith(base + sep) || (isGallery && !Object.hasOwn(mime, extname(file)))) {
      res.writeHead(404).end()
      return
    }
    const bytes = await readFile(file)
    res.writeHead(200, {
      'Content-Type': mime[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(req.method === 'HEAD' ? undefined : bytes)
  } catch {
    res.writeHead(404).end('Not found')
  }
}).listen(port, host, () => console.log('Cube Room  http://' + host + ':' + port))
