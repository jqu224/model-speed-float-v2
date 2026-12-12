import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Player } from '@remotion/player'
import { random, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { fireworks } from './fireworks.js'
import artwork from './rewards.png'

const atlas = new Image()
atlas.src = artwork

const rewards = [
  ['发现出口', '下一关 · 慢一点'],
  ['稳稳通过', '下一关 · 加勒比大厅'],
  ['重力逆转', '获得注水能力'],
  ['浮出水面', '获得飞翔能力'],
  ['飞满一圈', '获得实体分身'],
  ['默契配合', '最后一关 · 回到起点'],
  ['回到起点', '七关完成 · 自由探索已解锁'],
]
const colors = ['#ffda60', '#ff8060', '#71f8f4', '#fffbdc', '#9e9bff', '#fb92cc']
const tau = Math.PI * 2
const clamp = (n) => Math.max(0, Math.min(n, 1))

function particles(level, count) {
  return Array.from({ length: count }, (_, i) => {
    const roll = (k) => random('mosu-' + level + '-' + i + '-' + k)
    return {
      i,
      angle: roll(1) * tau,
      speed: 0.5 + roll(2) * 1.1,
      delay: roll(3) * 0.45,
      phase: roll(4) * tau,
      size: 3 + roll(5) * 8,
      color: colors[Math.floor(roll(6) * colors.length)],
      x: roll(7),
      y: roll(8),
    }
  })
}

function burst(ctx, w, h, t, level, specks) {
  const size = Math.min(w, h)
  const scale = Math.min(1.6, size / 640)
  const wet = level === 2 || level === 3
  for (const p of specks) {
    const age = t - p.delay
    if (age < 0) continue
    const travel = 1 - Math.exp(-age * 2.9)
    let angle = p.angle + (level === 2 ? travel * 1.85 : 0)
    const radius = travel * p.speed
    let x = w * (0.5 + Math.cos(angle) * radius * 0.56)
    let y = h * (0.5 + Math.sin(angle) * radius * 0.54 + 0.17 * age * age)
    if (level === 3) {
      x = w * p.x + size * 0.055 * Math.sin(age * 4 + p.phase)
      y = h * (1.07 + 0.28 * p.y - age * p.speed * 0.93)
    } else if (level === 4) {
      x = w * (p.x - 0.35 + age * 0.62)
      y = h * (p.y + 0.12 * Math.sin(p.x * 5 + age * 3) - age * 0.17)
    } else if (p.i % 3 === 0) {
      x = w * (p.x + 0.08 * Math.sin(age * 4 + p.phase))
      y = h * (-0.08 + age * p.speed * 0.68)
    }
    if (x < -50 || x > w + 50 || y < -50 || y > h + 50) continue
    const gap = Math.hypot(
      (x - w / 2) / Math.min(w * 0.42, h * 0.58),
      (y - h / 2) / Math.min(w * 0.28, h * 0.22),
    )
    ctx.save()
    ctx.globalAlpha *= 0.11 + 0.89 * clamp((gap - 0.46) * 1.7)
    ctx.translate(x, y)
    ctx.rotate(angle + p.phase + age * 4)
    const r = p.size * scale
    ctx.globalAlpha *= clamp(age * 12) * (0.72 + 0.28 * Math.cos(age * 5 + p.phase))
    if (wet) {
      ctx.strokeStyle = p.i % 2 ? '#49b6b1' : '#77b0e1'
      ctx.lineWidth = 1.8 * scale
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, tau)
      ctx.stroke()
      ctx.fillStyle = '#7eeeff55'
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(-r * 0.3, -r * 0.36, r * 0.23, 0, tau)
      ctx.fill()
    } else {
      ctx.fillStyle = p.color
      if (p.i % 4 === 0) {
        ctx.beginPath()
        for (let k = 0; k < 8; k++) {
          const d = k % 2 ? r * 0.28 : r * 1.4
          ctx.lineTo(Math.cos((k * tau) / 8) * d, Math.sin((k * tau) / 8) * d)
        }
        ctx.closePath()
        ctx.fill()
      } else {
        ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(age * 8 + p.phase)), 1)
        ctx.fillRect(-r * 0.45, -r, r * 0.9, r * (level === 4 ? 4 : 2))
      }
    }
    ctx.restore()
  }
}

export function Celebration({ level, reduced }) {
  const frame = useCurrentFrame()
  const { width: w, height: h, fps, durationInFrames } = useVideoConfig()
  const canvas = useRef(null)
  const specks = useMemo(() => particles(level, w < h ? 42 : 72), [level, w, h])
  const t = frame / fps
  const duration = durationInFrames / fps
  const opacity = clamp((duration - t) * 4) * clamp((t + 0.02) * 8)
  const scale = reduced ? 1 : spring({ fps, frame, config: { damping: 14, stiffness: 156, mass: 0.8 } })
  useLayoutEffect(() => {
    const ctx = canvas.current.getContext('2d')
    ctx.clearRect(0, 0, w, h)
    if (reduced) return
    if ([1, 5, 6].includes(level)) fireworks(ctx, w, h, t, duration, level)
    if (level !== 6 || t > 2.25) burst(ctx, w, h, level === 6 ? t - 2.25 : t, level, specks)
  }, [frame, w, h, level, reduced, specks])
  const [headline, sub] = rewards[level]
  const font = Math.min(w * 0.104, h * 0.078, 88)
  const side = Math.min(w * 0.72, h * 0.51)
  const hue = ['#fce5be', '#e7ecc9', '#ceeee4', '#ffe5aa', '#e6e5fc', '#ffddcd', '#ffdeb0'][level]
  const column = level % 3
  const row = Math.floor(level / 3)
  return (
    <div
      style={{
        width: w,
        height: h,
        opacity,
        background: 'radial-gradient(ellipse at 50% 45%, #fff4e2 0%, #fff4e2 34%, ' + hue + ' 100%)',
        color: '#332c29',
        fontFamily: '"PingFang SC",system-ui,sans-serif',
      }}
    >
      <canvas ref={canvas} width={w} height={h} style={{ position: 'absolute', inset: 0 }} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: font * 0.11,
          transform: 'scale(' + scale + ')',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: side,
            height: side,
            backgroundImage: 'url("' + artwork + '")',
            backgroundSize: '300% 300%',
            backgroundPosition: column * 50 + '% ' + row * 50 + '%',
            maskImage: 'radial-gradient(ellipse, #000 61%, transparent 73%)',
          }}
        />
        <strong style={{ fontSize: font, fontWeight: 900, lineHeight: 1.43, letterSpacing: font * 0.055 }}>
          {headline}
        </strong>
        <div
          style={{
            fontSize: font * 0.44,
            fontWeight: 700,
            color: '#765031',
            opacity: reduced ? 1 : clamp((t - 0.22) * 5),
          }}
        >
          {sub}
        </div>
      </div>
    </div>
  )
}

export function celebrate(level, reduced, done) {
  const host = document.createElement('div')
  host.id = 'celebration'
  host.setAttribute('role', 'status')
  host.style.cssText = 'position:fixed;inset:0;z-index:50;overflow:hidden'
  document.body.append(host)
  const root = createRoot(host)
  const duration = reduced ? 1.15 : level === 6 ? 4.2 : 2.1
  const fps = 60
  let ended = false
  function finish() {
    if (ended) return
    ended = true
    clearTimeout(safety)
    window.removeEventListener('keydown', skip)
    root.unmount()
    host.remove()
    done()
  }
  function skip(event) {
    if (event.code === 'Escape') finish()
  }
  const safety = setTimeout(finish, duration * 1000 + 1250)
  window.addEventListener('keydown', skip)
  const size = Math.min(2, 1600 / Math.max(innerWidth, innerHeight))
  root.render(
    <Player
      component={Celebration}
      inputProps={{ level, reduced }}
      ref={(player) => {
        if (player) player.addEventListener('ended', finish)
      }}
      durationInFrames={Math.round(duration * fps)}
      fps={fps}
      compositionWidth={Math.round(innerWidth * size)}
      compositionHeight={Math.round(innerHeight * size)}
      autoPlay
      controls={false}
      clickToPlay={false}
      spaceKeyToPlayOrPause={false}
      moveToBeginningWhenEnded={false}
      numberOfSharedAudioTags={0}
      style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
    />,
  )
}
