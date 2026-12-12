export const forms = {
  rabbit: '蓝兔',
  turtle: '乌龟',
  duck: '小黄鸭',
  fish: '热带鱼',
  gull: '海鸥',
  mech: '机甲',
  plane: '红色飞机',
}

export const route = [
  ['staff-only', '消失的出口'],
  ['speed-limit', '慢一点'],
  ['flood', '加勒比大厅'],
  ['fill', '水漫金山'],
  ['flight', '穿过光环'],
  ['clone', '另一个我'],
  ['home', '回到起点'],
]

// Positions use hall coordinates, y at the feet. Each factory returns:
// {spawn:{x,y,z,yaw},items:[{id,kind,x,y,z,form?,label?,hidden?}],
//  goal, hint, prompt?, update(state,dt), interact(state,item)}
// kind: model (form), valve, pad, hatch, ring, barrier, gate, vortex.
// State: {p,stage,world,clone,elapsed,flip,open,notice(message),change(form),
// leaveClone(),resetPosition(),items}. items keyed by id. stage.goal = item id.
// Set world.water to surface height. Set flip=true once to invert the hall.
// Set open=true when ready. Host handles hatch/vortex proximity + transition.
// Host handles B copying models, F calls interact for nearest non-model.
// For invisible target markers use kind 'point'. Mutate item.hidden or x,y,z.
// stage.prompt = F action text, stage.hint = current clue. stage.spawn required.
