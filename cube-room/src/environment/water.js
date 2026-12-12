import * as THREE from 'three'
import { immersionFragment, surfaceFragment, surfaceVertex } from './water-shaders.js'

function makeBubbles(uniforms) {
  const geometry = new THREE.BufferGeometry()
  const seeds = []
  for (let i = 0; i < 780; i++) {
    seeds.push(Math.random() * 23.6 - 11.8, Math.random(), Math.random() * 19.6 - 9.8)
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(seeds, 3))
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `
      uniform float clock, level, opened, pixelHeight;
      uniform vec2 drain;
      varying float fade;
      void main() {
        float seed = position.y;
        float phase = fract(seed + clock * (.071 + .065 * fract(seed * 123.1)));
        vec3 p = vec3(position.x, phase * max(0., level-.07), position.z);
        p.xz += .09 * sin(vec2(seed * 104., seed*58.) + clock*1.45);
        if (opened > .5 && seed < .21) {
          float radius = .24 + (1. - phase) * 1.48;
          float angle = seed * 900. + clock*1.6 + phase*6.;
          p.xz = drain + vec2(cos(angle), sin(angle)) * radius;
          p.y = (1. - phase) * (1. - phase) * level;
        }
        vec4 viewPoint = viewMatrix * vec4(p,1.);
        gl_Position = projectionMatrix * viewPoint;
        gl_PointSize = clamp(pixelHeight * (.009+.018*seed) / max(.1,-viewPoint.z), 1., 26.);
        fade = smoothstep(0., .15, phase) * (1.-smoothstep(.84,1.,phase))
             * (1.-smoothstep(4., 11., -viewPoint.z)) * smoothstep(.02,.45,level);
      }`,
    fragmentShader: `
      varying float fade;
      void main() {
        vec2 p = gl_PointCoord * 2. - 1.;
        float r = length(p);
        float edge = smoothstep(.52,.85,r)*(1.-smoothstep(.85,1.,r));
        float shine = 1. - smoothstep(.08,.34,length(p+vec2(.33,.48)));
        gl_FragColor = vec4(.75,1.,.98, fade*(edge*.53+shine*.97));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const bubbles = new THREE.Points(geometry, material)
  bubbles.frustumCulled = false
  bubbles.renderOrder = 4
  return bubbles
}

function makeTether() {
  const thread = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(.014, .014, 1, 6),
    new THREE.MeshStandardMaterial({ color: 0xff7329, emissive: 0x532208 }), 12,
  )
  thread.frustumCulled = false
  const up = new THREE.Vector3(0, 1, 0)
  const previous = new THREE.Vector3()
  const next = new THREE.Vector3()
  const delta = new THREE.Vector3()
  const segment = new THREE.Object3D()
  function update(duck, anchor) {
    thread.visible = Boolean(duck && anchor)
    if (!thread.visible) return
    previous.copy(anchor)
    const slack = Math.max(0, .8 - previous.distanceTo(duck))
    for (let i = 0; i < thread.count; i++) {
      const t = (i + 1) / thread.count
      next.lerpVectors(anchor, duck, t)
      next.x += slack * .35 * Math.sin(Math.PI * t)
      delta.subVectors(next, previous)
      segment.scale.y = delta.length() + .003
      segment.position.copy(previous).lerp(next, .5)
      segment.quaternion.setFromUnitVectors(up, delta.normalize())
      segment.updateMatrix()
      thread.setMatrixAt(i, segment.matrix)
      previous.copy(next)
    }
    thread.instanceMatrix.needsUpdate = true
  }
  return { thread, update }
}

export function createWater(scene, renderer, camera) {
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  const size = new THREE.Vector2()
  const uniforms = {
    clock: { value: 0 }, level: { value: 0 }, pixelHeight: { value: 1 },
    drain: { value: new THREE.Vector2() }, opened: { value: 0 },
  }
  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 20, 180, 150).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms, vertexShader: surfaceVertex, fragmentShader: surfaceFragment,
      side: THREE.DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true,
    }),
  )
  surface.frustumCulled = false
  surface.renderOrder = 3
  const bubbles = makeBubbles(uniforms)
  const tether = makeTether()
  const water = new THREE.Group()
  water.name = 'hall-water'
  water.visible = tether.thread.visible = false
  water.add(surface, bubbles)
  scene.add(water, tether.thread)

  // One scene pass. The full-screen pass stops at the nearest opaque surface.
  const target = new THREE.WebGLRenderTarget(1, 1, {
    depthTexture: new THREE.DepthTexture(1, 1),
    type: renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType,
  })
  const unproject = new THREE.Matrix4()
  const eye = new THREE.Vector3()
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: {
      ...uniforms, unproject: { value: unproject }, eye: { value: eye },
      beauty: { value: target.texture }, depthMap: { value: target.depthTexture },
    },
    vertexShader: `
      varying vec2 screen;
      void main() {
        screen = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: immersionFragment,
    depthWrite: false, depthTest: false,
  }))
  quad.frustumCulled = false
  const screenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

  function update({ time, level, whirlpool, duck, anchor }) {
    tether.update(duck, anchor)
    water.visible = level > 0
    if (!water.visible) return
    uniforms.clock.value = reduced?.matches ? 0 : time
    uniforms.level.value = level
    uniforms.opened.value = whirlpool ? 1 : 0
    if (whirlpool) uniforms.drain.value.set(whirlpool.x, whirlpool.z)
  }

  function render() {
    if (!water.visible) return renderer.render(scene, camera)
    renderer.getDrawingBufferSize(size)
    if (!size.x || !size.y) return
    target.setSize(size.x, size.y)
    uniforms.pixelHeight.value = size.y
    const previous = renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(previous)
    unproject.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
    eye.setFromMatrixPosition(camera.matrixWorld)
    renderer.render(quad, screenCamera)
  }

  function dispose() {
    scene.remove(water, tether.thread)
    for (const object of [surface, bubbles, tether.thread, quad]) {
      object.geometry.dispose()
      object.material.dispose()
    }
    tether.thread.dispose()
    target.dispose()
  }
  return { update, render, dispose }
}
