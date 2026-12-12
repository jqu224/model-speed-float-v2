import * as T from 'three'
import { createAvatar } from '../player/hall-player.js'

const gold = 0xffba39
const cyan = 0x46fff2
const iron = 0x163847

function mesh(group, geometry, color, glow = false) {
  const material = glow
    ? new T.MeshBasicMaterial({ color })
    : new T.MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.28 })
  const part = new T.Mesh(geometry, material)
  group.add(part)
  return part
}

function ring(group, radius, width, color, glow = false) {
  return mesh(group, new T.TorusGeometry(radius, width, 8, 48), color, glow)
}

function bar(group, x, y, z, w, h, d, color, glow = false) {
  const part = mesh(group, new T.BoxGeometry(w, h, d), color, glow)
  part.position.set(x, y, z)
  return part
}

function hatch(group) {
  ring(group, 0.82, 0.105, iron)
  ring(group, 0.74, 0.035, 0xffffff, true)
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6
    const bolt = bar(
      group,
      0.84 * Math.sin(angle),
      0.84 * Math.cos(angle),
      0.094,
      0.17,
      0.052,
      0.045,
      gold,
      true,
    )
    bolt.rotation.z = -angle
  }
  const portal = mesh(group, new T.CircleGeometry(0.72, 48), iron, true)
  portal.material.side = T.DoubleSide
  portal.material.transparent = true
  portal.material.opacity = 0.75
  for (let i = 0; i < 3; i++) {
    const hoop = ring(group, 0.42 + i * 0.1, 0.013, cyan, true)
    hoop.position.z = -0.09 * i
  }
}

function valve(group) {
  bar(group, 0, 0.42, 0, 0.18, 0.84, 0.18, iron)
  bar(group, 0, 0.07, 0, 0.6, 0.14, 0.55, iron)
  const wheel = new T.Group()
  group.add(wheel)
  wheel.position.set(0, 0.8, 0.14)
  ring(wheel, 0.355, 0.06, 0xf44c1c)
  for (let i = 0; i < 3; i++)
    bar(wheel, 0, 0, 0, 0.68, 0.053, 0.058, 0xd63b16).rotation.z = (i * Math.PI) / 3
  mesh(wheel, new T.SphereGeometry(0.11, 12, 8), gold)
}

function build(item) {
  if (item.anchor) return new T.Group()
  if (item.kind === 'model') return createAvatar(item.form)
  const group = new T.Group()
  switch (item.kind) {
    case 'vortex':
      hatch(group)
      group.rotation.x = Math.PI / 2
      break
    case 'hatch':
      hatch(group)
      break
    case 'ring':
      ring(group, 1.12, 0.075, iron)
      ring(group, 1.06, 0.047, gold, true)
      ring(group, 1.21, 0.012, gold, true)
      break
    case 'valve':
      valve(group)
      break
    case 'pad':
      mesh(group, new T.CylinderGeometry(0.8, 0.86, 0.12, 32), iron).position.y = 0.06
      ring(group, 0.65, 0.05, gold, true).rotation.x = Math.PI / 2
      group.children[1].position.y = 0.14
      bar(group, 0, 0.14, 0, 0.62, 0.03, 0.14, gold, true)
      break
    case 'gate':
      for (const sign of [-1, 1]) {
        bar(group, sign * 1.5, 0.66, 0, 0.11, 1.32, 0.16, iron)
        bar(group, sign * 1.5, 1.32, 0, 0.22, 0.18, 0.2, 0xff4930, true)
        bar(group, 0, 0.025, sign * 0.48, 3, 0.03, 0.06, gold, true)
      }
      for (let i = -6; i <= 6; i++) bar(group, i * 0.22, 0.02, 0, 0.11, 0.025, 0.72, iron).rotation.y = 0.25
      break
    case 'barrier':
      bar(group, 0, 0.19, 0, 2, 0.38, 0.36, iron)
      bar(group, 0, 0.39, 0, 2, 0.03, 0.36, gold, true)
      break
  }
  return group
}

export function placeProps(scene, items) {
  const root = new T.Group()
  scene.add(root)
  const parts = items.map((item) => ({ item, node: build(item) }))
  for (const { node } of parts) root.add(node)
  const marker = new T.Group()
  const arrow = mesh(marker, new T.ConeGeometry(0.115, 0.18, 4), gold, true)
  arrow.rotation.x = Math.PI
  ring(marker, 0.105, 0.014, 0xfff6bc, true).rotation.x = Math.PI / 2
  marker.children[1].position.y = 0.14
  const halo = ring(marker, 0.54, 0.022, cyan, true)
  halo.rotation.x = Math.PI / 2
  root.add(marker)
  return {
    root,
    dispose() {
      for (const { node, item } of parts) {
        if (item.kind === 'model') continue
        node.traverse((mesh) => {
          mesh.geometry?.dispose()
          mesh.material?.dispose()
        })
      }
      marker.children.forEach((mesh) => {
        mesh.geometry.dispose()
        mesh.material.dispose()
      })
    },
    update(s, time, focus, idle) {
      for (const { node, item } of parts) {
        node.visible = !item.hidden
        node.position.set(item.x, item.y || 0, item.z)
        node.rotation.y = item.rotation || 0
        if (item.kind === 'vortex') {
          node.rotation.x = s.flip ? -Math.PI / 2 : Math.PI / 2
          node.position.y = s.flip ? 0.05 : 4.52
        }
        const active = s.stage.goal === item.id
        if (item.kind === 'model') {
          node.rotation.y += Math.atan2(s.p.x - item.x, s.p.z - item.z) + Math.PI
          node.scale.setScalar(focus === item ? 1.09 : 1)
        }
        if (item.kind === 'hatch') {
          node.children[1].material.color.set(s.open ? cyan : 0xff6941)
          node.children[14].material.color.set(s.open ? 0x008e99 : iron)
          for (const hoop of node.children.slice(15)) hoop.visible = s.open
        }
        if (item.kind === 'ring') {
          node.children[1].material.color.set(active ? gold : item.passed ? cyan : 0x79919b)
          node.children[2].visible = active
        }
        if (item.kind === 'valve') node.children[2].rotation.z = s.world.water > 0 ? 1 : 0
      }
      const goal = s.items[s.stage.goal]
      marker.visible = !!goal && !goal.hidden
      if (marker.visible) {
        const lift = goal.kind === 'ring' ? 1.4 : goal.kind === 'point' ? 1.58 : 1.12
        marker.position.set(goal.x, (goal.y || 0) + lift + 0.07 * Math.sin(time * 3), goal.z)
        halo.visible = ['point', 'model', 'pad', 'valve'].includes(goal.kind)
        halo.position.y = (goal.kind === 'point' ? 0.46 : (goal.y || 0) + 0.035) - marker.position.y
        halo.scale.setScalar(idle > 12 ? 1.15 + 0.13 * Math.sin(time * 4) : 1)
        arrow.material.color.set(idle > 22 ? cyan : gold)
      }
    },
  }
}
