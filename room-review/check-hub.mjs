// Run after exporting the viewer assets: node room-review/check-hub.mjs
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';

const read = name => readFileSync(new URL(name, import.meta.url));
function checkTriangle(points, source) {
  assert.equal(points.length, 3, source);
  const sides = points.map(([x,y],i) => {
    const [a,b] = points[(i+1)%3];
    return Math.hypot(x-a,y-b);
  }).sort((a,b)=>a-b);
  const [a,b,c] = sides;
  assert.ok(a > 0 && Math.abs(a/b-1)<1e-5, source+' 两柜边必须等长');
  assert.ok(Math.abs((a*a+b*b)/(c*c)-1)<1e-5, source+' 两柜边必须垂直');
  console.log(source, sides.map(n=>n.toFixed(3)).join(' / '));
}

const svg = read('floor-map.svg').toString();
const triangles = Array.from(svg.matchAll(/<polygon points="([^"]+)"/g),
  m=>m[1].trim().split(/\s+/).map(p=>p.split(',').map(Number))).filter(p=>p.length===3);
assert.equal(triangles.length,1);
checkTriangle(triangles[0],'平面图');
const data = read('room.glb');
const gltf = JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString());
const hub = gltf.nodes.find(n=>n.extras?.itemId==='kiosk');
const roof = hub.children.map(i=>gltf.nodes[i]).find(n=>n.name==='三角发光顶');
const positions = gltf.meshes[roof.mesh].primitives[0].attributes.POSITION;
const accessor = gltf.accessors[positions];
const view = gltf.bufferViews[accessor.bufferView];
const offset = 28+data.readUInt32LE(12)+(view.byteOffset||0)+(accessor.byteOffset||0);
assert.equal(accessor.componentType,5126);
const corners = new Map();
for(let i=0;i<accessor.count;i++){
  const start=offset+i*(view.byteStride||12);
  const xy=[data.readFloatLE(start),data.readFloatLE(start+4)];
  corners.set(xy.join(','),xy);
}
checkTriangle([...corners.values()],'GLB 发光顶');
