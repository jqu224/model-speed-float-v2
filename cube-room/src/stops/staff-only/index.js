export default {
  id: 'staff-only',
  title: '员工专用',
  env: { id: 'study', gravity: 9.8 },
  timeLimit: 90,
  variants: [{ id: 'hidden-desk' }],

  mount(ctx) {
    let deskMoved = false
    let solved = false
    let active = true
    ctx.hint('到书桌旁按交互键，推开挡住舱门的书桌')

    return {
      update(dt, input) {
        if (!active || solved || !input.interact) return
        const { target, form } = ctx.player
        if (target === 'desk' && !deskMoved && form === 'human') {
          deskMoved = true
          ctx.action('move-desk')
          ctx.hint('碰一碰蓝兔，再到员工面板按交互键')
        } else if (target === 'panel') {
          solved = deskMoved && form === 'rabbit'
          if (!solved)
            ctx.hint(deskMoved ? '仅限兔子使用。碰触蓝兔，再来按面板' : '书桌挡住了入口。先去推桌')
        }
      },
      solved: () => solved,
      dispose() {
        active = false
      },
    }
  },
}
