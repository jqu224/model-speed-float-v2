var JetAsset = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/room/red-jet.js
  var red_jet_exports = {};
  __export(red_jet_exports, {
    createRedJet: () => createRedJet
  });
  function createRedJet(T) {
    const stand = new T.Group(), hull = new T.Group(), lights = new T.Group();
    stand.name = "Display stand";
    hull.name = "Red shuttle";
    lights.name = "Lift glow";
    const red = 15148580, bright = 16729650, dark = 2368816, silver = 13028562;
    const edge = 9377563, grey = 6317428, gold = 16761664;
    const paints = /* @__PURE__ */ new Map();
    function part(parent, geo, color, x, y, z) {
      if (!paints.has(color)) {
        const metal = color === silver || color === grey;
        paints.set(color, new T.MeshStandardMaterial({
          color,
          metalness: metal ? 0.38 : 0.12,
          roughness: metal ? 0.32 : 0.48,
          emissive: color === 5893631 ? 3788778 : 0
        }));
      }
      const obj = new T.Mesh(geo, paints.get(color));
      obj.position.set(x, y, z);
      obj.castShadow = obj.receiveShadow = parent !== lights;
      parent.add(obj);
      return obj;
    }
    const cube = new T.BoxGeometry();
    function block(parent, color, x, y, z, w, h, d) {
      const obj = part(parent, cube, color, x, y, z);
      obj.scale.set(w, h, d);
      return obj;
    }
    function panel(parent, color, y, h, points) {
      const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)));
      const geo = new T.ExtrudeGeometry(shape, { depth: h, bevelSize: 9e-3, bevelThickness: 8e-3, bevelSegments: 2 });
      geo.rotateX(-Math.PI / 2);
      return part(parent, geo, color, 0, y, 0);
    }
    const mirror = (s, points) => points.map(([x, z]) => [s * x, z]);
    const base = [[-0.58, -0.47], [0.58, -0.47], [0.72, -0.32], [0.72, 0.32], [0.58, 0.47], [-0.58, 0.47], [-0.72, 0.32], [-0.72, -0.32]];
    panel(stand, grey, 0, 0.065, base);
    panel(stand, dark, 0.068, 0.022, base.map(([x, z]) => [x * 0.9, z * 0.86]));
    block(stand, grey, 0, 0.12, 0, 0.42, 0.06, 0.32);
    block(stand, grey, 0, 0.325, 0.014, 0.127, 0.44, 0.112).rotation.x = 0.22;
    block(stand, silver, 0, 0.325, 0.073, 0.066, 0.43, 0.012).rotation.x = 0.22;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) block(stand, i < 2 ? red : grey, s * 0.49, 0.097, i * 0.09 - 0.23, 0.16, 0.014, 0.057);
      block(stand, red, s * 0.26, 0.101, 0.36, 0.21, 0.014, 0.033);
    }
    panel(hull, edge, -0.139, 0.17, [[-0.18, 0.52], [-0.26, 0.17], [-0.105, -0.64], [0, -0.89], [0.105, -0.64], [0.26, 0.17], [0.18, 0.52]]);
    panel(hull, red, -0.042, 0.165, [[-0.135, 0.6], [-0.228, 0.24], [-0.16, -0.39], [0, -0.93], [0.16, -0.39], [0.228, 0.24], [0.135, 0.6]]);
    panel(hull, dark, 0.135, 0.074, [[-0.137, 0.14], [-0.12, -0.275], [0, -0.505], [0.12, -0.275], [0.137, 0.14]]);
    panel(hull, 3629697, 0.213, 0.018, [[-0.107, -0.08], [-0.09, -0.26], [0, -0.434], [0.09, -0.26], [0.107, -0.08]]);
    block(hull, dark, 0, 0.045, 0.613, 0.228, 0.085, 0.018);
    for (let i = 0; i < 4; i++) block(hull, bright, 0, 0.145, 0.235 + i * 0.073, 0.18, 0.035, 0.04);
    const ring = new T.CylinderGeometry(1, 1, 1, 32);
    for (const s of [-1, 1]) {
      const wing = mirror(s, [[0.14, -0.49], [0.36, -0.36], [0.974, 0.218], [0.985, 0.394], [0.815, 0.427], [0.21, 0.338]]);
      panel(hull, dark, -0.068, 0.086, wing);
      panel(hull, red, 0.022, 0.048, wing);
      panel(hull, bright, 0.078, 0.019, mirror(s, [[0.28, -0.35], [0.89, 0.208], [0.855, 0.262], [0.29, 0.043]]));
      panel(hull, red, 0.06, 0.098, mirror(s, [[0.168, -0.388], [0.315, -0.257], [0.317, 0.331], [0.21, 0.5]]));
      block(hull, dark, s * 0.32, 0.019, -0.319, 0.145, 0.13, 0.55).rotation.x = 0.14;
      block(hull, silver, s * 0.32, 0.061, -0.593, 0.086, 0.084, 0.06);
      block(hull, gold, s * 0.818, 0.087, 0.333, 0.143, 0.016, 0.043);
      for (let i = 0; i < 5; i++) block(hull, i % 2 ? dark : silver, s * 0.498, 0.083, 0.174 + i * 0.032, 0.114, 0.013, 0.022);
      for (let i = 0; i < 3; i++) block(hull, edge, s * 0.243, 0.169, 0.13 + i * 0.068, 0.092, 0.012, 0.026);
      for (const [x, y, z, r] of [[0.382, -0.106, 0.441, 0.158], [0.857, -0.046, 0.425, 0.099]]) {
        for (const [offset, rad, color] of [[-0.096, 1, dark], [-0.031, 0.94, grey], [9e-3, 0.88, silver], [0.038, 0.72, grey], [0.056, 0.6, dark]]) {
          const drum = part(hull, ring, color, s * x, y, z + offset);
          drum.scale.set(r * rad, offset < 0 ? 0.09 : 0.032, r * rad);
          drum.rotation.x = Math.PI / 2;
        }
        const glow = part(lights, ring, 5893631, s * x, y, z + 0.075);
        glow.rotation.x = Math.PI / 2;
        glow.scale.set(r * 0.47, 0.01, r * 0.47);
        const plume = part(lights, new T.ConeGeometry(r * 0.53, r * 2.25, 16), 5893631, s * x, y - r * 1.85, z - 0.07);
        plume.rotation.x = Math.PI;
      }
    }
    return { stand, hull, lights };
  }
  return __toCommonJS(red_jet_exports);
})();
