import { chromium } from 'playwright-core'
import { fileURLToPath } from 'node:url'
import { copyFile, mkdtemp, rm } from 'node:fs/promises'
import { constants } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const target = fileURLToPath(new URL('../room-review/room.glb', import.meta.url))
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' }),
  args: ['--enable-unsafe-swiftshader'],
})
const dir = await mkdtemp(join(tmpdir(), 'hall-'))
try {
  const page = await browser.newPage()
  page.on('pageerror', error => console.error(error))
  await page.goto(new URL('../room-review/index.html', import.meta.url).href)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.evaluate(async () => {
      const model = window.reviewScene.model.clone()
      model.traverse(node => { node.visible = true })
      const bytes = await new RoomKit.GLTFExporter().parseAsync(model, { binary: true })
      const link = document.createElement('a')
      link.download = 'room.glb'
      link.href = URL.createObjectURL(new Blob([bytes]))
      link.click()
    }),
  ])
  const source = join(dir, 'room.glb')
  await download.saveAs(source)
  await copyFile(source, target, constants.COPYFILE_EXCL)
  console.log('Created room-review/room.glb')
} finally {
  await browser.close()
  await rm(dir, { recursive: true, force: true })
}
