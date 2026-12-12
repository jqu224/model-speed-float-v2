// The same displacement is used by the surface mesh and the underwater pass.
const waves = `
  uniform float clock, level;
  uniform vec2 drain;
  uniform float opened;
  float surfaceAt(vec2 p) {
    float wave = .032 * sin(dot(p, vec2(2.2, 1.6)) + clock * 1.75)
               + .021 * sin(dot(p, vec2(-3.3, 2.8)) - clock * 2.1)
               + .009 * sin(dot(p, vec2(5.2, 6.7)) + clock * 2.7);
    float sink = 1.0 - smoothstep(.19, 1.42, distance(p, drain));
    return level + min(level * .36, 1.) * wave - opened * (level + .17) * sink * sink;
  }
`

export const surfaceVertex = `
  ${waves}
  varying vec3 world;
  void main() {
    world = vec3(position.x, surfaceAt(position.xz), position.z);
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
  }
`

export const surfaceFragment = `
  ${waves}
  varying vec3 world;
  void main() {
    vec2 p = world.xz;
    vec2 offset = p - drain;
    float radius = length(offset);
    if (opened > .5 && radius < .24) discard;
    float a = sin(5.7*p.x + 2.4*p.y + sin(p.y*5.8 + clock) + clock);
    float b = cos(10.*p.y - 2.*p.x + 1.7*sin(p.x*3.8 - clock) - clock);
    vec3 n = normalize(cross(dFdx(world), dFdy(world)));
    vec3 view = normalize(cameraPosition - world);
    n = normalize(n + vec3(.07*a, 0., .06*b));
    float fresnel = pow(1. - clamp(abs(dot(n, view)), 0., 1.), 3.);
    vec3 reflected = reflect(-view, n);
    float glint = pow(max(0., dot(reflected, normalize(vec3(.22, .72, .63)))), 70.);
    float ripples = smoothstep(.90, 1., sin(p.x*4. - p.y*17. + 2.*a + b - clock*1.2));
    vec3 color = mix(vec3(.008,.31,.36), vec3(.13,.73,.70), .48 + .29*a + .17*b);
    float foam = 0.;
    if (opened > .5 && radius < 2.) {
      float spiral = atan(offset.y, offset.x)*4. + radius*11. + clock*5.5;
      foam = (1.-smoothstep(.32, 1.95, radius)) *
             (.22 + .78*smoothstep(-.15, .83, sin(spiral + .38*b + .27*a)));
    }
    color += vec3(.78, 1., .97) * (glint*1.8 + .17*ripples + foam + .42*fresnel);
    float opacity = .40 + .36*fresnel + .18*ripples + .5*foam + .23*glint;
    if (!gl_FrontFacing) opacity *= .62;
    gl_FragColor = vec4(color, min(opacity, .94));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export const immersionFragment = `
  ${waves}
  uniform sampler2D beauty, depthMap;
  uniform mat4 unproject;
  uniform vec3 eye;
  varying vec2 screen;

  // Project a moving, folded interference pattern onto submerged geometry.
  float caustics(vec2 p) {
    float t = clock * .64;
    p *= 4.1;
    p += .68 * sin(p.yx*1.47 + vec2(t, -t)) + .32*cos(p*1.9 - t);
    vec3 ripple = sin(vec3(p.x + t, p.y - t, .75*(p.x+p.y) + t*.47));
    float ridge = abs(dot(ripple, vec3(.9, .95, .82)));
    return 1. - smoothstep(.0, .27, ridge);
  }

  float shafts(vec3 p) {
    // Sunlight refracted through the water travels obliquely into the hall.
    vec2 uv = p.xz + p.y * vec2(.55, .33);
    float band = uv.x + .24*uv.y + .044*sin(clock*.52 + uv.y*3.2);
    float edge = abs(fract(band*.34) - .5);
    float distanceToSlit = min(edge, abs(edge-.106));
    float intensity = 1. - smoothstep(.0, .049, distanceToSlit);
    float aperture = .54 + .46*cos(uv.y*1.57 - uv.x*.65);
    return intensity * aperture;
  }

  void main() {
    vec3 sceneColor = texture2D(beauty, screen).rgb;
    float depth = texture2D(depthMap, screen).x;
    vec4 point = unproject * vec4(screen*2. - 1., depth*2. - 1., 1.);
    vec3 hit = point.xyz / point.w;
    vec3 ray = hit - eye;
    float distanceM = length(ray);
    vec3 direction = ray / max(.001, distanceM);
    float start = 0., end = min(24., distanceM);
    if (abs(direction.y) > .0001) {
      float top = (level - eye.y) / direction.y;
      float bottom = (-.05 - eye.y) / direction.y;
      start = max(start, min(top, bottom));
      end = min(end, max(top, bottom));
    } else if (eye.y > level) end = 0.;
    if (end > start) {
      float path = end - start;
      vec3 transmission = exp(-vec3(.32, .115, .082) * path);
      float submersion = smoothstep(0., .16, surfaceAt(hit.xz) - hit.y);
      float light = caustics(hit.xz + hit.y * vec2(.55,.33)) * submersion;
      sceneColor += vec3(.21, .46, .37) * light * min(1., sceneColor.g*2. + .16);
      sceneColor = mix(vec3(.008,.24,.32), sceneColor, transmission);
      float stepSize = min(8., path) / 8.;
      float scatter = 0.;
      for (int i = 0; i < 8; ++i) {
        float s = (float(i) + .5) * stepSize;
        vec3 samplePos = eye + direction * (start+s);
        scatter += shafts(samplePos) * max(0., 1. - .11*s);
      }
      sceneColor += vec3(.16, .32, .26) * scatter * stepSize;
    }
    gl_FragColor = vec4(sceneColor, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
