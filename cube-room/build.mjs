import { build } from 'esbuild'
import { cp, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
await mkdir('dist', { recursive: true })
await build({
  entryPoints: { game: 'src/main.js' },
  outdir: 'dist',
  format: 'esm',
  target: 'es2022',
  bundle: true,
  loader: { '.glb': 'binary', '.png': 'file' },
  minify: true,
  logLevel: 'info',
})
await cp('index.html', 'dist/index.html')
if (existsSync('assets/v2fun')) await cp('assets/v2fun', 'dist/assets/v2fun', { recursive: true })

await mkdir('dist/assets', { recursive: true })
await cp('../room-review/room.glb', 'dist/assets/room.glb')
