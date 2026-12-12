// Shared by the gallery and the fifth stop. The stand stays in world space.
export function createRedJet(T) {
  const stand = new T.Group(), hull = new T.Group(), lights = new T.Group()
  stand.name = 'Display stand'
  hull.name = 'Red shuttle'
  lights.name = 'Lift glow'
  const red = 0xe72624, bright = 0xff4632, dark = 0x242530, silver = 0xc6ccd2
  const edge = 0x8f171b, grey = 0x606574, gold = 0xffc340
  const paints = new Map()
  function part(parent, geo, color, x, y, z) {
    if (!paints.has(color)) {
      const metal = color === silver || color === grey
      paints.set(color, new T.MeshStandardMaterial({
        color, metalness: metal ? 0.38 : 0.12, roughness: metal ? 0.32 : 0.48,
        emissive: color === 0x59edff ? 0x39cfea : 0,
      }))
    }
    const obj = new T.Mesh(geo, paints.get(color))
    obj.position.set(x,y,z)
    obj.castShadow = obj.receiveShadow = parent !== lights
    parent.add(obj)
    return obj
  }
  const cube = new T.BoxGeometry()
  function block(parent,color,x,y,z,w,h,d) {
    const obj = part(parent,cube,color,x,y,z)
    obj.scale.set(w,h,d)
    return obj
  }
  function panel(parent,color,y,h,points) {
    const shape = new T.Shape(points.map(([x,z]) => new T.Vector2(x,-z)))
    const geo = new T.ExtrudeGeometry(shape,{depth:h,bevelSize:.009,bevelThickness:.008,bevelSegments:2})
    geo.rotateX(-Math.PI/2)
    return part(parent,geo,color,0,y,0)
  }
  const mirror = (s,points) => points.map(([x,z]) => [s*x,z])
  const base = [[-.58,-.47],[.58,-.47],[.72,-.32],[.72,.32],[.58,.47],[-.58,.47],[-.72,.32],[-.72,-.32]]
  panel(stand,grey,0,.065,base)
  panel(stand,dark,.068,.022,base.map(([x,z]) => [x*.9,z*.86]))
  block(stand,grey,0,.12,0,.42,.06,.32)
  block(stand,grey,0,.325,.014,.127,.44,.112).rotation.x=.22
  block(stand,silver,0,.325,.073,.066,.43,.012).rotation.x=.22
  for (const s of [-1,1]) {
    for (let i=0;i<6;i++) block(stand,i<2?red:grey,s*.49,.097,i*.09-.23,.16,.014,.057)
    block(stand,red,s*.26,.101,.36,.21,.014,.033)
  }
  panel(hull,edge,-.139,.17,[[-.18,.52],[-.26,.17],[-.105,-.64],[0,-.89],[.105,-.64],[.26,.17],[.18,.52]])
  panel(hull,red,-.042,.165,[[-.135,.6],[-.228,.24],[-.16,-.39],[0,-.93],[.16,-.39],[.228,.24],[.135,.6]])
  panel(hull,dark,.135,.074,[[-.137,.14],[-.12,-.275],[0,-.505],[.12,-.275],[.137,.14]])
  panel(hull,0x376281,.213,.018,[[-.107,-.08],[-.09,-.26],[0,-.434],[.09,-.26],[.107,-.08]])
  block(hull,dark,0,.045,.613,.228,.085,.018)
  for(let i=0;i<4;i++) block(hull,bright,0,.145,.235+i*.073,.18,.035,.04)
  const ring = new T.CylinderGeometry(1,1,1,32)
  for(const s of [-1,1]) {
    const wing = mirror(s,[[.14,-.49],[.36,-.36],[.974,.218],[.985,.394],[.815,.427],[.21,.338]])
    panel(hull,dark,-.068,.086,wing)
    panel(hull,red,.022,.048,wing)
    panel(hull,bright,.078,.019,mirror(s,[[.28,-.35],[.89,.208],[.855,.262],[.29,.043]]))
    panel(hull,red,.06,.098,mirror(s,[[.168,-.388],[.315,-.257],[.317,.331],[.21,.5]]))
    block(hull,dark,s*.32,.019,-.319,.145,.13,.55).rotation.x=.14
    block(hull,silver,s*.32,.061,-.593,.086,.084,.06)
    block(hull,gold,s*.818,.087,.333,.143,.016,.043)
    for(let i=0;i<5;i++) block(hull,i%2?dark:silver,s*.498,.083,.174+i*.032,.114,.013,.022)
    for(let i=0;i<3;i++) block(hull,edge,s*.243,.169,.13+i*.068,.092,.012,.026)
    for(const [x,y,z,r] of [[.382,-.106,.441,.158],[.857,-.046,.425,.099]]) {
      for(const [offset,rad,color] of [[-.096,1,dark],[-.031,.94,grey],[.009,.88,silver],[.038,.72,grey],[.056,.6,dark]]) {
        const drum=part(hull,ring,color,s*x,y,z+offset)
        drum.scale.set(r*rad,offset<0?.09:.032,r*rad)
        drum.rotation.x=Math.PI/2
      }
      const glow=part(lights,ring,0x59edff,s*x,y,z+.075)
      glow.rotation.x=Math.PI/2
      glow.scale.set(r*.47,.01,r*.47)
      const plume=part(lights,new T.ConeGeometry(r*.53,r*2.25,16),0x59edff,s*x,y-r*1.85,z-.07)
      plume.rotation.x=Math.PI
    }
  }
  return {stand,hull,lights}
}
