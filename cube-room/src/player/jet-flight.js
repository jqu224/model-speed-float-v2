export const dock = { x: -1.68, y: 0.68, z: -1.14 }
export const approach = [dock.x, 0, dock.z + 0.86]
const cruise = 2.15
const lerp = (a,b,t) => a + (b-a)*t
const clamp = (n,limit) => Math.max(-limit, Math.min(limit,n))

export function createFlight() {
  let phase, elapsed, start, x, y, z, duration
  function transition(next, seconds) {
    start = {x,y,z}
    phase = next
    duration = seconds
    elapsed = 0
  }
  function board(position) {
    ;({x,y,z} = position)
    transition('boarding', .4)
  }
  function update(dt, input, reduced) {
    if (phase === 'flying' && input.interact)
      transition('returning', Math.max(.35,Math.hypot(x-dock.x,z-dock.z)/3.5))
    elapsed += dt
    const t = Math.min(1,elapsed/duration)
    const ease = t*t*(3-2*t)
    if (phase === 'flying') {
      const dx = input.x || 0, dz = input.z || 0
      const step = dt*2.8/Math.max(1,Math.hypot(dx,dz))
      x = clamp(x+dx*step,3.46)
      z = clamp(z+dz*step,2.14)
    } else if (phase === 'boarding' || phase === 'returning') {
      x = lerp(start.x,dock.x,ease)
      z = lerp(start.z,dock.z,ease)
      if (phase === 'boarding') y = lerp(start.y,dock.y,ease) + (reduced ? 0 : .27*Math.sin(t*Math.PI))
      if (t === 1) transition(phase === 'boarding' ? 'launching' : 'landing',.94)
    } else if (phase === 'launching' || phase === 'landing') {
      y = lerp(start.y,phase === 'launching' ? cruise : dock.y,ease)
      if (t === 1) transition(phase === 'launching' ? 'flying' : 'exit',.35)
    } else if (phase === 'exit') {
      y = lerp(dock.y,0,ease)
      z = lerp(dock.z,approach[2],ease)
      if (t === 1) phase = null
    }
    const seated = phase === 'boarding' ? ease : phase === 'exit' ? 1-ease : phase ? 1 : 0
    const pitch = !reduced && phase === 'launching' ? -.18*Math.sin(Math.PI*elapsed/duration) : 0
    return {phase,x,y,z,seated,pitch}
  }
  return { board, update, reset(){phase=null}, get active(){return !!phase} }
}
