// Run after exporting the room: node room-review/check-lounge.mjs
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const glb=readFileSync(new URL('room.glb',import.meta.url));
const {nodes}=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString());
const get=id=>nodes.find(n=>n.extras?.itemId===id);
const room=get('glass-lounge');
const posts=room.children.flatMap(i=>nodes[i].children??[]).map(i=>nodes[i]).filter(n=>n.matrix?.[5]===2.35 && n.matrix[0]===.055);
assert.equal(posts.length,4);
const depths=posts.map(p=>p.matrix[14]);
assert.ok(Math.abs(Math.max(...depths)-Math.min(...depths)-1.45)<.001,'玻璃房窄边应为 1.45 米');
const chairs=Array.from({length:3},(_,i)=>get('bean-'+(i+1)).matrix.slice(12,15));
for(const [x,y,z] of chairs){
  assert.ok(Math.abs(x-room.matrix[12])+.4<.725);
  assert.ok(Math.abs(z-room.matrix[14])+.4<1.9);
  assert.equal(y,.16);
}
const seats=Array.from({length:6},(_,i)=>get('soft-'+(i+1)).matrix.slice(12,15));
const [cx,,cz]=get('terrace').matrix.slice(12,15);
for(const axis of [0,2]){
  const values=seats.map(v=>v[axis]);
  assert.ok(Math.max(...values)-Math.min(...values)>1.4,'软座须在平台中部围放');
  assert.ok(Math.abs(values.reduce((a,b)=>a+b)/6-(axis===0?cx:cz))<.45);
}
for(const [id,degrees] of [['pet-room',-45],['discovery',-45],['wood',135],['pink-booth',135]]){
  const matrix=get(id).matrix;
  const yaw=Math.atan2(matrix[8],matrix[10])*180/Math.PI;
  assert.ok(Math.abs(yaw-degrees)<.01,id+' 朝向错误');
}
console.log('通过：玻璃房宽度、三个豆袋、平台软座分布、四格展位角度');
