import { swellGLSL } from './flood-waterline.js'

// Integrate in-scattering up to the nearest rendered surface. Geometry and the rabbit
// terminate each view ray naturally, including when they pass in front of a shaft.
const scatteringGLSL = `
  varying vec3 vFloodPoint;
  uniform vec3 flSource, flAxis, flAcross, flWide;
  uniform vec2 flOutlet, flHalfMouth;
  uniform float flHead, flTime, flOpen;

  float floodMedium(vec3 samplePoint) {
    vec2 p = samplePoint.xz;
    float t = flTime;
    float height = flHead;
    if (abs(samplePoint.y - flHead) < .16) height += ${swellGLSL};
    vec2 rim = abs(p - flOutlet) - flHalfMouth;
    float edge = max(rim.x, rim.y);
    if (flOpen > .93 && edge < -.32) return 0.;
    height -= (flHead + .55) * flOpen * (1. - smoothstep(-.36, .24, edge));
    return smoothstep(-.023, .045, height - samplePoint.y);
  }

  float floodShaft(vec3 p) {
    vec3 rel = p - flSource;
    float axial = dot(rel, flAxis);
    if (axial <= 0. || axial > 7.8) return 0.;
    float spread = 1. + axial * .115;
    float u = dot(rel, flAcross) / spread;
    float v = dot(rel, flWide) / spread;
    if (abs(u) > 1.65 || abs(v) > .50) return 0.;
    float feather = .125 + axial * .022;
    // Three slit images broaden as the rays travel into the cabin.
    float drift = .035 * sin(axial * 2.1 + flTime * .54);
    float edge = min(abs(u - .70 - drift), min(abs(u + drift), abs(u + .70 + drift)));
    float slits = exp(-edge * edge / (feather * feather));
    float profile = exp(-v * v / (.051 + axial * .006));
    float waterPath = min(axial, max(0., flHead - p.y) / max(.25, abs(flAxis.y)));
    return slits * profile * exp(-.31 * waterPath) / (1. + .035 * axial * axial);
  }

  vec3 floodScatter(vec3 surface) {
    vec3 segment = surface - cameraPosition;
    float lengthM = length(segment);
    if (lengthM < .002 || min(surface.y, cameraPosition.y) > flHead + .15) return vec3(0.);
    vec3 ray = segment / lengthM;
    float nearM = 0., farM = lengthM;
    // Clip the march to the water slab before sampling the exact rippled waterline.
    if (abs(ray.y) > .0001) {
      float cap = (flHead + .15 - cameraPosition.y) / ray.y;
      if (ray.y < 0.) nearM = clamp(cap, 0., lengthM);
      else farM = clamp(cap, 0., lengthM);
    }
    // Further clip to the slit bundle's finite thickness. Eight samples resolve
    // the aperture even if the ray's first opaque hit is the opposite wall.
    float incidence = dot(ray, flWide);
    float transverse = dot(cameraPosition - flSource, flWide);
    if (abs(incidence) > .001) {
      float a = (-.90 - transverse) / incidence, b = (.90 - transverse) / incidence;
      nearM = max(nearM, min(a,b));
      farM = min(farM, max(a,b));
    }
    if (farM <= nearM) return vec3(0.);
    float ds = (farM - nearM) / 8.;
    float scatter = 0.;
    for (int i = 0; i < 8; ++i) {
      float along = nearM + (float(i) + .5) * ds;
      vec3 p = cameraPosition + ray * along;
      scatter += floodMedium(p) * floodShaft(p) * exp(-.12 * (along - nearM));
    }
    float phase = .69 + .31 * pow(max(0., dot(-ray, flAxis)), 3.);
    return vec3(.70,1.,.79) * scatter * ds * phase * 3.8;
  }
`

export function createFloodLight({ THREE, w, hardware, scene, surfaceMaterial }) {
  // Angled inspection glass with three real illuminated slits in a watertight frame.
  const window = w.group(hardware, [1.72, 3.48, -3.72])
  window.name = 'flood-inspection-light'
  w.piece(window, 'box', [0,0,0], [2.06, 0.54, 0.19], 0x394b4f, false, true)
  for (const x of [-0.70,0,0.70]) {
    w.piece(window, 'box', [x,0,.1], [.34,.38,.045], 0x243c3d, false, true)
    w.piece(window, 'box', [x,0,.137], [.23,.29,.03], 0xc9f3dc, true)
  }
  const axis = new THREE.Vector3(-.69,-.65,.52).normalize()
  const across = new THREE.Vector3(1,0,0).addScaledVector(axis, -axis.x).normalize()
  const wide = new THREE.Vector3().crossVectors(axis, across).normalize()
  const worldRotation = new THREE.Quaternion()
  const uniforms = surfaceMaterial.uniforms
  const bindings = {
    flSource: { value: new THREE.Vector3() }, flAxis: { value: new THREE.Vector3() },
    flAcross: { value: new THREE.Vector3() }, flWide: { value: new THREE.Vector3() },
    flHead: uniforms.head, flOpen: uniforms.open, flTime: uniforms.time,
    flOutlet: uniforms.outlet, flHalfMouth: uniforms.halfMouth,
  }
  // A submerged observer also sees the scattered light between their eye and the
  // underside of the waves. Above the water that same ray has no submerged length.
  Object.assign(surfaceMaterial.uniforms, bindings)
  surfaceMaterial.fragmentShader = scatteringGLSL + surfaceMaterial.fragmentShader.replace(
    '#include <tonemapping_fragment>',
    'gl_FragColor.rgb += floodScatter(world);\n#include <tonemapping_fragment>')
  const variants = new Map(), replacements = new Map()
  function variant(original) {
    if (!original?.isMeshStandardMaterial || original.transparent) return original
    if (variants.has(original)) return variants.get(original)
    const material = original.clone()
    material.onBeforeCompile = function(shader, renderer) {
      original.onBeforeCompile.call(original, shader, renderer)
      Object.assign(shader.uniforms, bindings)
      shader.vertexShader = 'varying vec3 vFloodPoint;\n' + shader.vertexShader.replace(
        '#include <project_vertex>', `#include <project_vertex>
        vec4 floodVertex = vec4(transformed, 1.);
        #ifdef USE_BATCHING
          floodVertex = batchingMatrix * floodVertex;
        #endif
        #ifdef USE_INSTANCING
          floodVertex = instanceMatrix * floodVertex;
        #endif
        vFloodPoint = (modelMatrix * floodVertex).xyz;`)
      shader.fragmentShader = scatteringGLSL + shader.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        'gl_FragColor.rgb += floodScatter(vFloodPoint);\n#include <tonemapping_fragment>')
    }
    material.customProgramCacheKey = () => 'flood-slit-scattering:' + original.customProgramCacheKey()
    variants.set(original, material)
    return material
  }
  function setActive(on) {
    if (on && !replacements.size) {
      scene.traverse((mesh) => {
        if (!mesh.isMesh) return
        const original = mesh.material
        const optical = Array.isArray(original) ? original.map(variant) : variant(original)
        if (optical === original) return
        replacements.set(mesh, original)
        mesh.material = optical
      })
    } else if (!on) {
      for (const [mesh, original] of replacements) mesh.material = original
      for (const material of variants.values()) material.dispose()
      replacements.clear()
      variants.clear()
    }
  }
  function update() {
    window.getWorldQuaternion(worldRotation)
    window.localToWorld(bindings.flSource.value.set(0,0,.14))
    bindings.flAxis.value.copy(axis).applyQuaternion(worldRotation)
    bindings.flAcross.value.copy(across).applyQuaternion(worldRotation)
    bindings.flWide.value.copy(wide).applyQuaternion(worldRotation)
  }
  return { setActive, update }
}
