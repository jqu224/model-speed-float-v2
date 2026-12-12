import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three'

// Bake in room coordinates so reflections and wall washes turn with the hall.
function surface(width, height, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * 84)
  canvas.height = Math.round(height * 84)
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / width, canvas.height / height)
  paint(ctx, width, height)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return new MeshBasicMaterial({ map })
}

function gradient(ctx, width, height, stops) {
  const fill = ctx.createLinearGradient(0, 0, 0, height)
  for (const [offset, color] of stops) fill.addColorStop(offset, color)
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, width, height)
}

function wash(ctx, x, y, radiusX, radiusY, intensity) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(radiusX, radiusY)
  const falloff = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  falloff.addColorStop(0, '#fffdf4')
  falloff.addColorStop(0.33, '#fff9e87a')
  falloff.addColorStop(1, '#fff9e800')
  ctx.globalAlpha = intensity
  ctx.fillStyle = falloff
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}

function paintCeiling(ctx, width, depth) {
  gradient(ctx, width, depth, [
    [0, '#aaa9a3'],
    [0.035, '#d4d2cc'],
    [0.53, '#d9d6cf'],
    [0.96, '#dfddd7'],
    [1, '#b8b5ac'],
  ])
  for (let x = 1; x < width; x += 2) {
    for (let z = 1; z < depth; z += 2) {
      wash(ctx, x, z, 0.95, 0.95, 0.55)
      wash(ctx, x, z, 0.27, 0.27, 0.95)
    }
  }
  // Shallow recessed linear return grilles between the downlight rows.
  for (const x of [3, 9, 15, 21]) {
    for (const z of [4, 10, 16]) {
      ctx.fillStyle = '#eeeae0'
      ctx.fillRect(x - 1.41, z - 0.12, 2.82, 0.24)
      ctx.fillStyle = '#aaa9a4'
      ctx.fillRect(x - 1.39, z - 0.1, 2.78, 0.2)
      ctx.fillStyle = '#666864'
      for (let i = 0; i < 5; i++) ctx.fillRect(x - 1.37, z - 0.08 + i * 0.035, 2.74, 0.019)
    }
  }
}

function paintWall(ctx, width, height) {
  gradient(ctx, width, height, [
    [0, '#a7a59c'],
    [0.05, '#d5d1c7'],
    [0.35, '#dfdcd4'],
    [0.92, '#cec9bf'],
    [1, '#aca79d'],
  ])
  for (let x = 1; x < width; x += 2) {
    wash(ctx, x, 0.43, 1.36, 2.5, 0.76)
  }
}

function repeat(root, geometry, color, positions) {
  const mesh = new InstancedMesh(geometry, new MeshBasicMaterial({ color }), positions.length)
  const matrix = new Matrix4()
  positions.forEach(([x, y, z], i) => mesh.setMatrixAt(i, matrix.makeTranslation(x, y, z)))
  root.add(mesh)
}

export function lightHall({ root, height, anchors }) {
  const room = new Group()
  room.name = '大厅吊顶与墙面'
  root.add(room)
  const ceiling = new Mesh(new PlaneGeometry(24, 20), surface(24, 20, paintCeiling))
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.y = height
  room.add(ceiling)

  const lights = []
  for (let x = -11; x <= 11; x += 2) {
    for (let z = -9; z <= 9; z += 2) lights.push([x, height - 0.012, z])
  }
  repeat(room, new CylinderGeometry(0.114, 0.114, 0.02, 24), 0xbcb9ad, lights)
  repeat(room, new CylinderGeometry(0.089, 0.089, 0.027, 24), 0xfffef5, lights)

  const sides = surface(20, height, paintWall)
  for (const side of [-1, 1]) {
    const panel = new Mesh(new PlaneGeometry(20, height), sides)
    panel.rotation.y = (-side * Math.PI) / 2
    panel.position.set(side * 11.899, height / 2, 0)
    room.add(panel)
  }
  const rearHeight = height - 3.08
  const transom = new Mesh(new PlaneGeometry(24, rearHeight), surface(24, rearHeight, paintWall))
  transom.position.set(0, height - rearHeight / 2, -9.95)
  room.add(transom)
  repeat(room, new BoxGeometry(0.045, 0.105, 20), 0x938e83, [
    [-11.88, 0.052, 0],
    [11.88, 0.052, 0],
  ])
  repeat(room, new BoxGeometry(0.08, 0.05, 20), 0xaca99f, [
    [-11.88, height - 0.025, 0],
    [11.88, height - 0.025, 0],
  ])
  repeat(room, new BoxGeometry(24, 0.09, 0.16), 0xa4a099, [
    [0, height - 0.045, 9.95],
    [0, height - 0.045, -9.95],
  ])

  // Extend the survey model's short columns and pendant cables to the slab.
  const shell = root.getObjectByName('建筑外壳')
  const caps = []
  const extensions = []
  for (const column of shell.children) {
    if (!column.isMesh || column.position.y < 1) continue
    const { x, y, z } = column.position
    if (y > 2) caps.push([x, height - 0.08, z])
    else extensions.push([x, (height + 3.48) / 2, z])
  }
  const booth = anchors.get('booth-column').position
  caps.push([booth.x, height - 0.08, booth.z])
  repeat(room, new CylinderGeometry(0.36, 0.36, 0.16, 40), 0xe1dfd7, caps)
  repeat(room, new CylinderGeometry(0.36, 0.36, height - 3.48, 40), 0xe1dfd7, extensions)
  const pendantFace = new MeshBasicMaterial({ color: 0xffefd0 })
  const wires = []
  for (const [id, fixture] of anchors) {
    if (!id.startsWith('pendant-')) continue
    fixture.traverse((mesh) => {
      if (mesh.name.startsWith('暖光圆形扩散面')) mesh.material = pendantFace
    })
    for (let i = 0; i < 3; i++) {
      const angle = fixture.rotation.y + (i * 2 * Math.PI) / 3
      wires.push([
        fixture.position.x + 0.48 * Math.sin(angle),
        (4.44 + height) / 2,
        fixture.position.z + 0.48 * Math.cos(angle),
      ])
    }
  }
  repeat(room, new CylinderGeometry(0.006, 0.006, height - 4.44, 6), 0xb4b1ab, wires)
}
