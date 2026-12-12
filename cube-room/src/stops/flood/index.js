import { floodSeconds as timeLimit } from '../../room/flood-room.js'
const standard = { id: 'inverted-cabin', holdSeconds: 0.65 }

export default {
  id: 'flood',
  title: '进水',
  env: { id: 'vortex', gravity: 9.8, water: true },
  timeLimit,
  variants: [standard],

  mount(ctx, variant = standard) {
    const rule = typeof variant === 'object' ? variant : standard
    let gravityEaten = false
    let swimHintShown = false
    let held = 0
    let flipping = false
    let landed = false
    let solved = false
    let active = true
    ctx.hint('出口在天花板上。趟过进水区，靠近重力数字，按 E 吞食。')

    return {
      update(dt, input) {
        if (!active || solved) return
        if (ctx.elapsed >= timeLimit) {
          active = false
          ctx.fail('水位抵达舱顶，轿厢断电')
          return
        }
        const { player } = ctx
        if (!gravityEaten && !swimHintShown && player.swimming) {
          swimHintShown = true
          ctx.hint('水已把你托起。靠近重力数字，按住 X 下潜到它旁边，按 E 吞食。')
        }
        if (
          !gravityEaten &&
          player.form === 'rabbit' &&
          player.target === 'gravity-digit' &&
          input.eat
        ) {
          gravityEaten = true
          ctx.action('gravity-eaten')
          ctx.hint('长按 R 反转重力，让天花板上的逃生舱口来到脚下。')
        }
        if (gravityEaten && !flipping) {
          held = input.flip ? held + dt : 0
          ctx.action('flip-charge', Math.min(1, held / rule.holdSeconds))
          if (held >= rule.holdSeconds) {
            flipping = true
            ctx.action('start-flip')
            ctx.hint(player.swimming ? '重力已反转，水会托住你。留意正在翻下来的舱口。' : '重力已反转，正在落向原来的天花板。')
          }
        }
        if (flipping && (player.floodLanded || player.floodCanExit) && !landed) {
          landed = true
          ctx.hint(player.floodLanded ? '落地了。走进敞开的逃生舱口，从井口落下。' : '舱口已打开。游向井口，让泄下去的水带你出舱。')
        }
        if (flipping && player.flipComplete && player.floodEscaped) solved = true
      },
      solved: () => solved,
      dispose() {
        active = false
      },
    }
  },
}
