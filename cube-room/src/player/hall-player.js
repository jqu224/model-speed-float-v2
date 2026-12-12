import { Box3, MathUtils, Ray, Vector3 } from 'three'
export { createAvatar, animateAvatar, registerMech } from './hall-avatars.js'

const { clamp, damp } = MathUtils
const profiles = {
  rabbit: { speed: 3.9, height: 1.04, radius: .22 },
  turtle: { speed: 1.06, height: .44, radius: .26 },
  duck: { speed: 2.65, height: .62, radius: .23 },
  fish: { speed: 3.55, height: .42, radius: .16 },
  gull: { speed: 4.6, height: .45, radius: .21 },
  mech: { speed: 2.12, height: 1.45, radius: .29 },
  plane: { speed: 5.45, height: .43, radius: .24 },
}

// Horizontal slices let a jump land on a low prop without climbing a wall.
function floorAt(world, x, z, radius) {
  let top = 0
  for (const item of world.obstacles) {
    if (item.object?.visible === false) continue
    const dx = x - clamp(x, item.minX, item.maxX)
    const dz = z - clamp(z, item.minZ, item.maxZ)
    if (dx * dx + dz * dz < radius * radius) top = Math.max(top, item.height)
  }
  return top
}

function moveAcrossFloor(p, world, radius, dx, dz) {
  const { minX, maxX, minZ, maxZ } = world.bounds
  const nextX = clamp(p.x + dx, minX + radius, maxX - radius)
  const nextZ = clamp(p.z + dz, minZ + radius, maxZ - radius)
  const current = floorAt(world, p.x, p.z, radius)
  const allowed = Math.max(current, p.y + .075)
  if (floorAt(world, nextX, p.z, radius) <= allowed) p.x = nextX
  if (floorAt(world, p.x, nextZ, radius) <= allowed) p.z = nextZ
  return floorAt(world, p.x, p.z, radius)
}

function advance(p, input, world, dt) {
  const profile = profiles[p.form]
  const water = world.water || 0
  const submerged = water > p.y + .12
  const swimming = p.form === 'fish' && water > .22 && p.y <= water
  const flying = p.form === 'gull' || p.form === 'plane'
  const forward = input.forward || 0
  const right = input.right || 0
  const yaw = input.yaw || 0
  const length = Math.hypot(forward, right)
  const speed = profile.speed * (submerged && !swimming && p.form !== 'duck' ? .59 : 1)
  const stride = speed / Math.max(1, length)
  const dx = (right * Math.cos(yaw) - forward * Math.sin(yaw)) * stride
  const dz = (-forward * Math.cos(yaw) - right * Math.sin(yaw)) * stride
  const response = p.form === 'mech' ? 7 : p.form === 'plane' ? 6 : 24
  p.vx = damp(p.vx || 0, dx, response, dt)
  p.vz = damp(p.vz || 0, dz, response, dt)
  if (length > .01) {
    const turn = Math.atan2(-dx, -dz) - p.yaw
    p.yaw += damp(0, Math.atan2(Math.sin(turn), Math.cos(turn)), response, dt)
  }
  const floor = moveAcrossFloor(p, world, profile.radius, p.vx * dt, p.vz * dt)
  const lift = Number(!!input.jump) - Number(!!input.dive)
  let ceiling = world.height - profile.height
  p.vy ??= 0
  if (p.form === 'duck' && water > .15 && p.y <= water + .04) {
    const target = Math.max(floor, water - .15)
    p.vy = damp(p.vy, clamp((target - p.y) * 5, -2.5, 2), 10, dt)
  } else if (swimming || (flying && p.y >= water - .28)) {
    if (swimming) ceiling = Math.min(ceiling, water - .2)
    p.vy = damp(p.vy, lift * (swimming ? 2.15 : 2.8), 13, dt)
  } else {
    if (p.form === 'rabbit' && input.jump && !p.jumpHeld && p.grounded) {
      p.vy = submerged ? 2.45 : 5.85
    }
    p.vy = submerged ? Math.max(-1.7, p.vy - 6.4 * dt) : p.vy - 16 * dt
  }
  p.jumpHeld = !!input.jump
  // Changing shape beside a wall may enlarge the contact radius. Never teleport onto the wall.
  const support = floor <= p.y + .075 ? floor : 0
  p.y = clamp(p.y + p.vy * dt, support, Math.max(support, ceiling))
  p.grounded = p.y <= support + .0001
  if ((p.grounded && p.vy < 0) || (p.y >= ceiling && p.vy > 0)) p.vy = 0
}

export function movePlayer(p, input, world, dt) {
  const steps = Math.max(1, Math.ceil(dt * 90))
  for (let step = 0; step < steps; step++) advance(p, input, world, dt / steps)
}

const ray = new Ray()
const box = new Box3()
const hit = new Vector3()
const target = new Vector3()

function clearDistance(world, yaw, pitch, distance) {
  const { minX, maxX, minZ, maxZ } = world.bounds
  ray.direction.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
  box.min.set(minX + .08, .10, minZ + .08)
  box.max.set(maxX - .08, world.height - .08, maxZ - .08)
  let reach = distance
  if (ray.intersectBox(box, hit)) reach = Math.min(reach, hit.distanceTo(ray.origin))
  for (const item of world.obstacles) {
    if (item.object?.visible === false) continue
    box.min.set(item.minX - .09, 0, item.minZ - .09)
    box.max.set(item.maxX + .09, item.height + .53, item.maxZ + .09)
    if (!box.containsPoint(ray.origin) && ray.intersectBox(box, hit)) {
      reach = Math.min(reach, hit.distanceTo(ray.origin) - .03)
    }
  }
  return Math.max(.03, reach)
}

export function followCamera(camera, p, input, world, dt) {
  const yaw = input.yaw ?? p.yaw
  const pitch = clamp(input.pitch ?? .22, -1.12, 1.3)
  const eyeHeight = Math.min(world.height - .16, p.y + profiles[p.form].height * .77 + .16)
  ray.origin.set(p.x, eyeHeight, p.z)
  const distance = input.distance || 3.2
  // The avatar can fly right up to the roof. Flatten the boom there while
  // retaining the player's requested viewing direction.
  const limit = Math.min(distance, 2.35)
  const floorPitch = Math.asin(clamp((.1 - eyeHeight) / limit, -1, 1))
  const roofPitch = Math.asin(clamp((world.height - .08 - eyeHeight) / limit, -1, 1))
  let chosen = clamp(pitch, floorPitch, roofPitch)
  const viewOffset = clamp(chosen - pitch, -.34, .34)
  let reach = clearDistance(world, yaw, chosen, distance)
  // When backed into a low table, raise the boom before zooming into the avatar.
  if (reach < Math.min(2.15, distance) && chosen >= -.05) {
    for (let angle = chosen + .12; angle < 1.48; angle += .12) {
      const candidate = clearDistance(world, yaw, angle, distance)
      if (candidate > reach + .03) {
        reach = candidate
        chosen = angle
      }
      if (reach >= Math.min(2.65, distance)) break
    }
  }
  const previous = camera.userData.hallReach
  if (previous > 0 && reach > previous && dt > 0) reach = damp(previous, reach, 9, dt)
  camera.userData.hallReach = reach
  ray.direction.set(Math.sin(yaw) * Math.cos(chosen), Math.sin(chosen), Math.cos(yaw) * Math.cos(chosen))
  ray.at(reach, camera.position)
  target.copy(ray.origin).addScaledVector(ray.direction, -.75)
  target.y += (.12 + viewOffset) * (reach + .75)
  camera.lookAt(target)
}
