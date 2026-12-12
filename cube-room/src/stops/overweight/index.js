export default {
  id: 'overweight',
  title: '超重',
  env: { id: 'zero-gravity', gravity: 0 },
  timeLimit: 90,
  variants: [{ id: 'missing-weight' }],

  mount(ctx) {
    let ready = false
    let solved = false
    let active = true
    ctx.hint('载重不足。在打印口输入物件名称，打印一件带重量读数的道具')

    return {
      update(dt, input) {
        if (!active || solved) return
        const prop = ctx.printed
        if (!prop?.asset || !Number.isFinite(prop.weight) || prop.weight <= 0) return
        if (!ready) {
          ready = true
          ctx.hint('靠近道具，切回蓝兔，按 E 吃掉重量读数')
        }
        if (ctx.player.target !== 'prop' || !input.eat) return
        if (ctx.player.form !== 'rabbit') {
          ctx.hint('只有蓝兔能吃数字。按 Tab 切换到蓝兔，再按 E')
          return
        }
        solved = true
        ctx.action('weight-entered', prop.weight)
      },
      solved: () => solved,
      dispose() {
        active = false
      },
    }
  },
}
