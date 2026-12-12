const standard = { id: 'red-sweep', limit: 2.4, cycle: 5, lit: 2.6, crossingTime: 0.35 }

export default {
  id: 'speed-limit',
  title: '限速',
  env: { id: 'moon', gravity: 1.63 },
  timeLimit: 90,
  variants: [standard],

  mount(ctx, variant = standard) {
    const rule = typeof variant === 'object' ? variant : standard
    let lamp
    let walkingTime = 0
    let crossed = false
    let jumpingForPanel = false
    let panelArmed = false
    let solved = false
    let active = true
    ctx.hint('碰乌龟变身，慢慢穿过头顶红灯下的测速带。红灯亮时超速会断电。')

    return {
      update(dt, input) {
        if (!active || solved) return
        const { player } = ctx
        const isLit = ctx.elapsed % rule.cycle < rule.lit
        if (lamp !== isLit) {
          lamp = isLit
          ctx.action('speed-light', lamp)
        }
        if (lamp && player.inSpeedZone && player.speed > rule.limit) {
          active = false
          ctx.fail('测速超限，轿厢断电。试试乌龟的步速')
          return
        }
        if (!crossed) {
          if (player.inSpeedZone && player.form === 'tortoise') {
            if (player.speed > 0.05) walkingTime += dt
          } else {
            if (
              player.passedSpeedZone &&
              player.form === 'tortoise' &&
              walkingTime >= rule.crossingTime
            ) {
              crossed = true
              ctx.hint('已过测速带。走到舱门右侧的高处按钮下，切回蓝兔，等红灯灭时起跳。')
            }
            walkingTime = 0
          }
        }
        const besidePanel = crossed && player.form === 'rabbit' && player.target === 'panel'
        if (player.justJumped) jumpingForPanel = besidePanel && !lamp
        else if (!besidePanel || !player.airborne) jumpingForPanel = false
        if (!panelArmed && jumpingForPanel && player.panelReachable) {
          panelArmed = true
          ctx.action('high-button-lit', true)
          ctx.hint('碰到了！按钮已亮起，按 F 确认发车。')
        }
        if (panelArmed && besidePanel && input.interact) solved = true
      },
      solved: () => solved,
      dispose() {
        active = false
      },
    }
  },
}
