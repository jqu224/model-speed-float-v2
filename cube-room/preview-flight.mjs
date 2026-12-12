import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'

const { outputFiles } = await build({
  entryPoints: ['src/main.js'], outdir:'dist', bundle:true, minify:true, write:false,
  format:'iife', target:'es2022', loader:{'.glb':'binary'},
  define:{'location.search':JSON.stringify('?stop=flight')},
})
const output = ext => outputFiles.find(f=>f.path.endsWith(ext)).text
const html = (await readFile('index.html','utf8'))
  .replace('<link rel="stylesheet" href="./game.css" />', () => '<style>'+output('.css')+'</style>')
  .replace('<script type="module" src="./game.js"></script>', () => '<script>'+output('.js').replace(/<\/script/gi,'<\\/script')+'</script>')
await writeFile('../previews/flight.html',html)
