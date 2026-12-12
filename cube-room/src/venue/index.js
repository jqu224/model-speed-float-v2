import { Box3, InstancedMesh, Matrix4 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// The survey uses metres, with the street entrance at +Z.
const bounds = { minX: -11.85, maxX: 11.85, minZ: -9.85, maxZ: 9.85 }
const splitItems = new Set(['stage', 'stools', 'entrance-sign', 'print-chairs', 'wood'])

export function collectObstacles(root, anchors) {
  const obstacles = []
  function add(itemId, object) {
    const { min, max } = new Box3().setFromObject(object)
    // Leave the carpets and suspended decor out of the walking collision map.
    if (min.y > 0.3 || max.y < 0.18) return
    obstacles.push({
      itemId, object,
      minX: min.x, maxX: max.x, minZ: min.z, maxZ: max.z, height: max.y,
    })
  }
  for (const [id, item] of anchors) {
    if (id === 'tree' || id === 'print-round') {
      // The canopy and the models overhang these round floor footprints.
      const { x, z } = id === 'tree' ? item.position : { x: -3.3, z: -5.95 }
      const radius = id === 'tree' ? 0.9 : 0.72
      obstacles.push({
        itemId: id, object: item,
        minX: x - radius, maxX: x + radius, minZ: z - radius, maxZ: z + radius,
        height: id === 'tree' ? 0.45 : 0.78,
      })
      if (id === 'tree') {
        obstacles.push({
          itemId: id, object: item,
          minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3, height: 3.9,
        })
      }
    } else if (id === 'kiosk') {
      // The rear of the triangular counter is open. Use the actual plinths
      // instead of sealing its entire footprint with one rectangular box.
      item.traverse(child => {
        if (child.isMesh) add(id, child)
      })
    } else if (splitItems.has(id)) {
      for (const child of item.children) add(id, child)
    } else {
      add(id, item)
    }
  }
  const shell = root.getObjectByName('建筑外壳')
  for (const child of shell.children) {
    // Only the six structural columns rise directly from the shell as meshes.
    if (child.isMesh) add('column', child)
  }
  return obstacles
}

// Batch repeated static pieces within each fixture. The fixture itself remains
// addressable, so moving it or hiding it also affects the batch.
function batchFixture(fixture) {
  const batches = new Map()
  fixture.traverse(mesh => {
    if (!mesh.isMesh || mesh === fixture || mesh.children.length || mesh.material.transparent) return
    const key = `${mesh.geometry.id}:${mesh.material.id}`
    if (!batches.has(key)) batches.set(key, [])
    batches.get(key).push(mesh)
  })
  const inverse = fixture.matrixWorld.clone().invert()
  const local = new Matrix4()
  for (const group of batches.values()) {
    if (group.length < 3) continue
    const { geometry, material } = group[0]
    const instances = new InstancedMesh(geometry, material, group.length)
    group.forEach((mesh, index) => {
      instances.setMatrixAt(index, local.multiplyMatrices(inverse, mesh.matrixWorld))
      mesh.removeFromParent()
    })
    fixture.add(instances)
  }
}

async function prepareVenue() {
  const { scene: root } = await new GLTFLoader().loadAsync('./assets/room.glb')
  root.updateMatrixWorld(true)
  const anchors = new Map()
  root.traverse(node => {
    if (node.userData.itemId) anchors.set(node.userData.itemId, node)
  })
  const obstacles = collectObstacles(root, anchors)
  // Keep individually removable stools and named interactable meshes intact.
  const interactive = new Set([...splitItems, 'kiosk', 'print-jet', 'print-mech'])
  let start = performance.now()
  for (const [id, item] of anchors) {
    if (!interactive.has(id)) batchFixture(item)
    if (performance.now() - start > 16) {
      if (globalThis.scheduler?.yield) await globalThis.scheduler.yield()
      else await new Promise(resolve => setTimeout(resolve, 0))
      start = performance.now()
    }
  }
  root.updateMatrixWorld(true)
  return { root, anchors, bounds, obstacles, height: 4.6 }
}

let pending

export async function loadVenue() {
  pending ??= prepareVenue().catch(error => {
    pending = undefined
    throw error
  })
  return pending
}
