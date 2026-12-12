// The physical models remain the only source of forms after the ending.
export function addExhibits(stage) {
  const displays = [
    ['plane', -2.85, 0.78, -5.855, 'print-jet'],
    ['mech', -3.15, 0.78, -5.94, 'print-mech'],
    ['gull', 2.5, 0, -3.7],
    ['duck', 2.15, 0, -4.95],
    ['fish', -6, 0.5, 5.4],
    ['turtle', 5.3, 0, -2.31],
  ]
  for (const [form, x, y, z, anchor] of displays) {
    if (stage.items.some((item) => item.form === form)) continue
    stage.items.push({ id: 'extra-' + form, kind: 'model', form, x, y, z, anchor })
  }
}

export function exploreAction(state, code) {
  if (code === 'clone') {
    state.leaveClone()
    state.notice('已留下实体分身')
  } else if (code === 'water') {
    state.fillTarget = state.world.water > 0.5 ? 0 : 2.7
    state.notice(state.fillTarget ? '大厅开始注水' : '正在排水')
  } else if (code === 'clear') {
    state.cleared = true
    const stools = state.items.stools
    if (stools && !stools.hidden) {
      state.cleared = false
      state.stage.interact(state, stools)
    }
    state.notice('已消除舞台圆凳')
  }
}
