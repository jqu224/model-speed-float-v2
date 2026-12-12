import * as T from 'three'
import { buildRabbit, buildTortoise, makeWorkshop } from '../room/actors.js'
import { createRedJet } from '../room/red-jet.js'

const workshop = makeWorkshop(T)
const templates = new Map()
const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const white = 0xfff8e9
const ink = 0x152534
const gold = 0xffa526
const sides = [-1, 1]

function oval(parent, color, x, y, z, rx, ry, rz) {
  return workshop.piece(parent, 'sphere', [x, y, z], [rx, ry, rz], color)
}

function eyes(parent, x, y, z, size) {
  for (const side of sides) {
    oval(parent, ink, side * x, y, z, size, size, size)
    oval(parent, white, side * x, y + size * .32, z - size * .8, size * .31, size * .31, size * .31)
  }
}

function duck(parent) {
  const yellow = 0xffd01a
  oval(parent, yellow, 0, .215, .025, .305, .214, .37)
  oval(parent, yellow, 0, .455, -.18, .218, .218, .22)
  oval(parent, 0xf4741a, 0, .414, -.39, .144, .048, .119)
  oval(parent, gold, 0, .444, -.402, .148, .04, .122)
  oval(parent, yellow, 0, .28, .32, .112, .095, .168).rotation.x = -.53
  eyes(parent, .13, .494, -.354, .033)
  for (const side of sides) {
    oval(parent, 0xffaf0a, side * .26, .24, .055, .07, .104, .216).rotation.x = -.29
  }
}

function fish(parent) {
  const orange = 0xff6029
  oval(parent, orange, 0, .23, 0, .154, .222, .403)
  for (const side of sides) {
    oval(parent, ink, 0, .23, side * .165, .147, .21, .067)
    oval(parent, white, 0, .23, side * .165, .149, .212, .047)
    oval(parent, gold, side * .15, .19, -.02, .106, .035, .085).rotation.y = side * -.54
  }
  const tail = workshop.group(parent, [0, .23, .31])
  tail.name = 'tail'
  for (const side of sides) {
    oval(tail, orange, 0, side * .054, .105, .027, .067, .154).rotation.x = side * -.53
  }
  oval(parent, orange, 0, .41, .041, .035, .092, .143)
  eyes(parent, .09, .267, -.316, .043)
}

function gull(parent) {
  oval(parent, white, 0, .205, 0, .153, .16, .414)
  oval(parent, white, 0, .335, -.322, .139, .132, .17)
  oval(parent, gold, 0, .318, -.515, .062, .046, .134)
  eyes(parent, .101, .357, -.423, .021)
  for (const side of sides) {
    const wing = workshop.group(parent, [side * .095, .26, 0])
    wing.name = 'wing' + side
    oval(wing, 0xc4d4df, side * .269, 0, 0, .344, .052, .189).rotation.y = side * .24
    oval(wing, white, side * .555, 0, .028, .253, .042, .127).rotation.y = side * -.4
    for (let i = 0; i < 3; i++) {
      oval(wing, ink, side * (.789 - i * .044), 0, .128 + i * .043, .155, .023, .04)
        .rotation.y = side * (-.48 - i * .22)
    }
    oval(parent, white, side * .067, .183, .347, .078, .032, .218).rotation.y = side * .26
    oval(parent, gold, side * .069, .034, .026, .038, .034, .086)
  }
}

function mech(parent) {
  const panel = (xyz, size, color) => workshop.piece(parent, 'box', xyz, size, color, false, true)
  panel([0, .79, 0], [.39, .41, .26], ink)
  panel([0, .96, -.047], [.51, .188, .26], white)
  panel([0, .925, -.19], [.128, .086, .033], 0xed4833)
  panel([0, 1.19, 0], [.246, .264, .243], white)
  panel([0, 1.19, -.122], [.234, .084, .039], ink)
  panel([0, 1.19, -.145], [.184, .026, .012], 0x58e4ff)
  for (const side of sides) {
    panel([side * .13, 1.316, -.116], [.025, .304, .025], gold).rotation.z = -side * .93
    panel([side * .151, .34, 0], [.203, .59, .213], white)
    panel([side * .151, .077, -.039], [.228, .154, .33], 0xcf3527)
    panel([side * .349, .823, 0], [.157, .43, .176], white)
    panel([side * .366, 1.027, 0], [.274, .219, .312], white).rotation.z = -side * .23
    panel([side * .349, .536, 0], [.148, .141, .173], ink)
    panel([side * .169, .92, .16], [.156, .336, .119], 0x465669)
  }
}

export function registerMech(model) {
  if (!model) return
  const copy = model.clone()
  copy.position.set(0, 0, 0)
  copy.rotation.set(0, Math.PI, 0)
  const bounds = new T.Box3().setFromObject(copy)
  const size = bounds.getSize(new T.Vector3())
  if (!(size.y > .01)) return
  const scale = 1.45 / size.y
  copy.scale.multiplyScalar(scale)
  copy.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-scale)
  copy.position.y = -bounds.min.y * scale
  const group = new T.Group()
  group.add(copy)
  templates.set('mech', group)
}

function template(form) {
  const body = new T.Group()
  if (form === 'rabbit' || form === 'turtle') {
    const build = form === 'rabbit' ? buildRabbit : buildTortoise
    const animal = build(workshop, body)
    animal.rotation.y = Math.PI
    animal.scale.setScalar(.78)
    if (form === 'turtle') animal.position.y = .035
  } else if (form === 'plane') {
    const { hull, lights } = createRedJet(T)
    const jet = workshop.group(body, [0, .375, 0])
    jet.scale.setScalar(.65)
    jet.add(hull, lights)
  } else {
    const build = { duck, fish, gull, mech }[form]
    build(body)
  }
  body.traverse(part => {
    if (part.isMesh) part.castShadow = true
  })
  return body
}

export function createAvatar(form) {
  if (!templates.has(form)) templates.set(form, template(form))
  const avatar = new T.Group()
  avatar.name = form
  avatar.add(templates.get(form).clone())
  return avatar
}

export function animateAvatar(group, p, time, moving) {
  const body = group.children[0]
  const motion = reduced?.matches ? .1 : 1
  const step = moving ? Math.sin(time * (p.form === 'mech' ? 7 : 12)) * motion : 0
  body.position.y = Math.abs(step) * (p.form === 'rabbit' ? .082 : .024)
  body.rotation.z = step * (p.form === 'duck' ? .115 : .043)
  if (p.form === 'fish') body.getObjectByName('tail').rotation.y = Math.sin(time * 13) * .58 * motion
  if (p.form === 'gull') {
    const flap = p.grounded ? .05 : Math.sin(time * 11) * .56 * motion
    for (const side of sides) body.getObjectByName('wing' + side).rotation.z = side * (.08 + flap)
  }
  if (p.form === 'fish' || p.form === 'plane' || p.form === 'gull') {
    body.rotation.x = clampPitch(p.vy || 0) * motion
  }
}

function clampPitch(speed) {
  return T.MathUtils.clamp(speed * .13, -.42, .42)
}
