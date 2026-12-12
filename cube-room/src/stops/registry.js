import staff from './staff-only/index.js'
import speed from './speed-limit/index.js'
import flood from './flood/index.js'
import weight from './overweight/index.js'
import scan from './where-am-i/index.js'

export const stations = new Map([staff, speed, flood, weight, scan].map((stop) => [stop.id, stop]))
