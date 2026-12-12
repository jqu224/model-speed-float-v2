// Amplitudes are in metres. Physics, the water mesh and in-scattering use these same swells.
const waves = [
  { amplitude: 0.085, x: 2.0, z: 1.3, speed: 1.7 },
  { amplitude: 0.038, x: 4.3, z: -2.1, speed: -2.2 },
]
export const swellGLSL = waves.map((w) =>
  w.amplitude + ' * sin(p.x * ' + w.x.toFixed(1) + ' + p.y * ' + w.z.toFixed(1) +
  ' + t * ' + w.speed.toFixed(1) + ')'
).join(' + ')

export function floodDepthAt(seconds, duration, ceiling) {
  const initial = 0.33, surge = 1.18, surgeSeconds = 6
  if (seconds < surgeSeconds) return initial + (surge - initial) * Math.max(0, seconds) / surgeSeconds
  return surge + (ceiling - surge) * Math.min(1, (seconds - surgeSeconds) / (duration - surgeSeconds))
}

export function sampleFloodSurface(x, z, head, t, opening, hatch) {
  const edge = Math.max(Math.abs(x + hatch.x) - hatch.width / 2,
    Math.abs(z - hatch.z) - hatch.depth / 2)
  if (opening > 0.93 && edge < -0.32) return -2
  const k = Math.max(0, Math.min(1, (edge + 0.36) / 0.60))
  const drawdown = (head + 0.55) * opening * (1 - k * k * (3 - 2 * k))
  let level = head - drawdown
  for (const wave of waves)
    level += wave.amplitude * Math.sin(x * wave.x + z * wave.z + t * wave.speed)
  return level
}
