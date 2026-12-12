const standard = { id: 'final-scan', answer: '2,2,2' }

export default {
  id: 'where-am-i',
  title: '你在哪一层',
  env: { id: 'core', gravity: 9.8 },
  timeLimit: 90,
  variants: [standard],

  mount(ctx, variant = standard) {
    const rule = typeof variant === 'object' ? variant : standard
    let solved = false
    let active = true
    ctx.hint('选中真实坐标，到扫描位按 F。也可先靠近红色飞机，按 F 登机起飞')

    return {
      update(dt, input) {
        if (!active || !input.interact) return
        if (ctx.player.target !== 'scan' && !ctx.player.scanning) return
        if (!ctx.selectedCoord) {
          ctx.hint('扫描台还没收到坐标。先在面板选一个位置')
          return
        }
        active = false
        if (ctx.selectedCoord === rule.answer) {
          solved = true
        } else {
          ctx.fail('坐标不符，扫描中断。翻转会颠倒视野，井道坐标保持原方向')
        }
      },
      solved: () => solved,
      dispose() {
        active = false
      },
    }
  },
}
