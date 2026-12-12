import route from './stops.json' with { type: 'json' }

export { route }
export const routeCells = route.flatMap((stop) => [...stop.via, stop.coord])
export const coordKey = (coord) => coord.join(',')

export function entryFor(search) {
  const params = new URLSearchParams(search)
  const index = route.findIndex((stop) => stop.id === params.get('stop'))
  return { index: Math.max(0, index), debug: index >= 0, variant: 0 }
}

export function arrivalForms(index) {
  return [
    'human',
    ...(index >= 1 ? ['rabbit'] : []),
    ...(index >= 2 ? ['tortoise'] : []),
    ...(index >= 4 ? ['prop'] : []),
  ]
}
