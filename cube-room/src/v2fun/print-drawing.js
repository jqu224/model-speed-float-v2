// Orthographic sections let the print diagram match the in-room geometry.
export function drawPrintDiagram(canvas, kind) {
  const pen = canvas.getContext('2d')
  if (!pen) return
  const w = canvas.width
  const h = canvas.height
  pen.clearRect(0, 0, w, h)
  function point(x, y, z) {
    return [w / 2 + (x - z) * 27, h / 2 - y * 39 + (x + z) * 13]
  }
  function line(points, color = '#6fcfff', width = 1.5) {
    pen.beginPath()
    for (const [index, coords] of points.entries()) {
      const [x, y] = point(...coords)
      if (index) pen.lineTo(x, y)
      else pen.moveTo(x, y)
    }
    pen.strokeStyle = color
    pen.lineWidth = width
    pen.stroke()
  }
  for (let i = -4; i <= 4; i++) {
    line(
      [
        [i, -1.08, -4],
        [i, -1.08, 4],
      ],
      '#16313b',
      0.9
    )
    line(
      [
        [-4, -1.08, i],
        [4, -1.08, i],
      ],
      '#16313b',
      0.9
    )
  }
  if (kind === 'box') {
    for (const y of [-1, -0.5, 0, 0.5, 1]) {
      line(
        [
          [-1, y, -1],
          [1, y, -1],
          [1, y, 1],
          [-1, y, 1],
          [-1, y, -1],
        ],
        y === 1 || y === -1 ? '#8ee5ff' : '#407c9b'
      )
    }
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        line([
          [x, -1, z],
          [x, 1, z],
        ])
    return
  }
  function radius(y) {
    return kind === 'sphere' ? Math.sqrt(Math.max(0, 1 - y * y)) * 1.25 : 1.1
  }
  const ring = (a, y) => [Math.cos(a) * radius(y), y, Math.sin(a) * radius(y)]
  for (let row = 0; row <= 8; row++) {
    const y = row / 4 - 1
    line(
      Array.from({ length: 65 }, (_, i) => ring((i * Math.PI) / 32, y)),
      row % 4 === 0 ? '#8ee5ff' : '#407c9b'
    )
  }
  for (let side = 0; side < 8; side++) {
    line(Array.from({ length: 33 }, (_, i) => ring((side * Math.PI) / 4, i / 16 - 1)))
  }
}
