export const turn = Math.PI * 2
export const checkpoints = [
  [0, 0],
  [-3, 1],
  [1, 2],
  [3, -1],
  [0, 0],
  [-2, -2],
]
export const goal = 800
export function newCourse() {
  let next = 0,
    score = 0,
    exitAngle = null
  return function advance(angle, x, y) {
    let event = ''
    const step = turn / checkpoints.length
    if (exitAngle === null && angle >= (next + 0.5) * step) {
      const [dx, dy] = checkpoints[next++ % checkpoints.length]
      if (Math.hypot(dx - x, dy - y) <= 2.35) {
        score += 100
        event = 'hit'
      } else event = 'miss'
    }
    const laps = Math.floor(angle / turn)
    if (exitAngle === null && laps >= 2 && score >= goal) {
      exitAngle = angle + 1.05
      event = 'open'
    }
    if (exitAngle !== null && angle >= exitAngle) {
      if (Math.abs(x - 3) < 2.6 && Math.abs(y - 1) < 2.45) event = 'finish'
      else {
        exitAngle += 1.55
        event = 'retry'
      }
    }
    return { score, laps, event, exitAngle, next }
  }
}
