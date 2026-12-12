import { random } from 'remotion'

const gold = '#ffbf58'
const aqua = '#4ce6ed'
const pink = '#ff76ac'
const white = '#fff1d5'
const tau = Math.PI * 2

// Times mark the break of each shell, in seconds. Positions are viewport fractions.
const finale = [
  [0.48, 0.17, 0.32, 0.2, gold],
  [0.71, 0.81, 0.26, 0.23, aqua],
  [1.1, 0.39, 0.15, 0.19, pink],
  [1.47, 0.89, 0.62, 0.16, white],
  [1.67, 0.09, 0.63, 0.18, aqua],
  [2.05, 0.66, 0.19, 0.21, gold],
  [2.37, 0.22, 0.27, 0.24, pink],
  [2.84, 0.85, 0.33, 0.23, gold],
  [2.93, 0.11, 0.38, 0.2, aqua],
  [3.12, 0.5, 0.15, 0.22, white],
]

const sideBursts = [
  [0.41, 0.15, 0.31, 0.155, gold],
  [0.41, 0.85, 0.31, 0.155, gold],
  [0.86, 0.09, 0.63, 0.105, aqua],
  [0.86, 0.91, 0.63, 0.105, aqua],
]

// Seed once so seeking to any Remotion frame reproduces the same shell.
const stars = Array.from({ length: 88 }, (_, i) => {
  const angle = ((i + random('angle' + i) * 0.72) * tau) / 88
  const speed = (0.73 + 0.33 * random('speed' + i)) * (i % 3 === 0 ? 0.56 : 1)
  return {
    x: Math.cos(angle) * speed,
    y: Math.sin(angle) * speed,
    life: 0.83 + 0.48 * random('life' + i),
    flicker: tau * random('flicker' + i),
    width: 0.65 + 0.82 * random('width' + i),
  }
})

function glow(ctx, x, y, radius, color, opacity) {
  const brush = ctx.createRadialGradient(x, y, 0, x, y, radius)
  brush.addColorStop(0, color)
  brush.addColorStop(1, color + '00')
  ctx.globalAlpha = opacity
  ctx.fillStyle = brush
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

function launch(ctx, age, height, side, scale, opacity) {
  const rise = Math.min(1, 1 + age / 0.4)
  for (let i = 0; i < 18; i++) {
    const u = 1 - rise + i * 0.016
    const x = side * height * 0.11 * u
    const y = height * (0.46 * u + 0.54 * u * u)
    const spark = 1 - i / 18
    ctx.globalAlpha = opacity * spark * spark
    ctx.fillStyle = i < 3 ? white : gold
    ctx.beginPath()
    ctx.arc(x + scale * Math.sin(i * 3.8) * i * 0.13, y, scale * (1 + spark), 0, tau)
    ctx.fill()
    if (i === 0) glow(ctx, x, y, 11 * scale, gold, opacity)
  }
}

function burst(ctx, age, radius, color, scale, opacity, compact) {
  const flash = Math.exp(-age * 9)
  glow(ctx, 0, 0, radius * (0.4 + 0.5 * age), color, opacity * (0.1 + 0.58 * flash))
  glow(ctx, 0, 0, radius * 0.25, white, opacity * flash)
  const distance = (t) => radius * (1 - Math.exp(-3.45 * t))
  const fall = (t) => radius * 0.34 * t * t
  const head = distance(age)
  for (let i = 0; i < stars.length; i++) {
    if (compact && i % 2) continue
    const star = stars[i]
    const life = age / star.life
    if (life >= 1) continue
    const fade = opacity * Math.min(1, (1 - life) * 1.95)
    const x = head * star.x
    const y = head * star.y + fall(age)
    const tailTime = Math.max(0, age - 0.21 - life * 0.2 - star.width * 0.041)
    const tail = distance(tailTime)
    const mid = (age + tailTime) / 2
    const stroke = i % 7 === 0 ? white : color
    ctx.beginPath()
    ctx.moveTo(tail * star.x, tail * star.y + fall(tailTime))
    ctx.quadraticCurveTo(distance(mid) * star.x, distance(mid) * star.y + fall(mid), x, y)
    ctx.strokeStyle = stroke
    ctx.lineWidth = scale * star.width * 3.3
    ctx.globalAlpha = fade * 0.19
    ctx.stroke()
    ctx.lineWidth = scale * star.width
    ctx.globalAlpha = fade * 0.84
    ctx.stroke()
    const twinkle = 0.63 + 0.37 * Math.sin(age * 26 + star.flicker)
    if (i % 4 === 0) glow(ctx, x, y, 8 * scale, color, fade * twinkle * 0.55)
    ctx.globalAlpha = fade * twinkle
    ctx.fillStyle = white
    ctx.beginPath()
    ctx.arc(x, y, scale * star.width * 1.33, 0, tau)
    ctx.fill()
    if (i % 3 === 0 && age > 0.3) {
      ctx.fillStyle = gold
      ctx.fillRect(tail * star.x, tail * star.y + fall(age), scale * 1.6, scale * 1.6)
    }
  }
}

export function fireworks(ctx, w, h, t, duration, level) {
  if (![1, 5, 6].includes(level) || t <= 0 || t >= duration || w <= 0 || h <= 0) return
  const compact = level !== 6
  const unit = Math.min(w, h)
  const scale = Math.max(0.68, unit / 800)
  const opacity = ctx.globalAlpha * Math.min(1, (duration - t) / 0.35)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  for (const [time, x, y, size, color] of compact ? sideBursts : finale) {
    const age = (t - time) * (compact ? 1.24 : 1)
    if (age < -0.4 || age > 1.31) continue
    ctx.save()
    ctx.translate(x * w, y * h)
    if (age < 0) {
      const height = x > 0.3 && x < 0.7 ? h * 0.18 : h * (1.02 - y)
      launch(ctx, age, height, Math.sign(x - 0.5), scale, opacity)
    } else {
      if (x > 0.5) ctx.scale(-1, 1)
      burst(ctx, age, unit * size * 1.34, color, scale * 1.18, opacity, compact)
    }
    ctx.restore()
  }
  ctx.restore()
}
