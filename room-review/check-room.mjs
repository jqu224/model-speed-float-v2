// Run node room-review/check-room.mjs after exporting the hall.
import './check-hub.mjs';
import './check-lounge.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const data=readFileSync(new URL('room.glb',import.meta.url));
const length=data.readUInt32LE(12);
const {nodes,accessors,meshes,bufferViews}=JSON.parse(data.subarray(20,20+length));
const item=id=>nodes.find(n=>n.extras?.itemId===id);
function parts(node,name){
  return (node.children??[]).flatMap(i=>{
    const n=nodes[i];
    return [...(n.name?.startsWith(name)?[n]:[]),...parts(n,name)];
  });
}
function vertices(n,offsets=[0,8]){
  const a=accessors[meshes[n.mesh].primitives[0].attributes.POSITION];
  const v=bufferViews[a.bufferView];
  assert.equal(a.componentType,5126);
  const base=28+length+(a.byteOffset||0)+(v.byteOffset||0);
  return Array.from({length:a.count},(_,i)=>offsets.map(k=>data.readFloatLE(base+i*(v.byteStride||12)+k)));
}
const desk=item('desk-5');
assert.equal(parts(desk,'拼接桌单元').length,2);
assert.equal(parts(item('vip-screen'),'金属屏扇').length,3);
const seats=nodes.filter(n=>n.extras?.itemId?.startsWith('vip-chair-'));
assert.equal(seats.length,6);
for(const side of [-1,1]){
  const row=seats.filter(n=>side*(n.matrix[14]-desk.matrix[14])>0);
  assert.equal(row.length,3);
  assert.equal(new Set(row.map(n=>n.matrix[12])).size,3);
  for(const chair of row){
    assert.ok(chair.matrix[10]*side>.99);
    assert.ok(Math.abs(chair.matrix[12]-desk.matrix[12])<1.48);
    assert.ok(Math.abs(chair.matrix[14]-desk.matrix[14])<1);
    assert.equal(parts(chair,'弧形座背').length,1);
  }
}
const counter=item('resin');
assert.deepEqual(counter.matrix.slice(12,15),item('booth-column').matrix.slice(12,15));
const tops=parts(counter,'环柱弧桌');
assert.equal(tops.length,3);
const footprint=[...tops,...parts(counter,'靠展位收口板')].flatMap(n=>vertices(n));
assert.ok(footprint.every(([x,z])=>Math.hypot(x,z)>.39));
assert.equal(new Set(footprint.map(([x,z])=>Math.floor((Math.atan2(x,z)+Math.PI)*12/Math.PI)%24)).size,24);
// Sample both diagonal joints on the exported triangles. Keep the column and rear opening clear.
function shellCoverage(shell){
  const mesh=meshes[shell.mesh].primitives[0],points=vertices(shell);
  let order=points.map((_,i)=>i);
  if(mesh.indices!==undefined){
    const a=accessors[mesh.indices],v=bufferViews[a.bufferView];
    const start=28+length+(v.byteOffset||0)+(a.byteOffset||0);
    const bytes={5121:1,5123:2,5125:4}[a.componentType];
    order=Array.from({length:a.count},(_,i)=>data.readUIntLE(start+i*bytes,bytes));
  }
  const faces=[];
  for(let i=0;i<order.length;i+=3){
    const [[x,z],[u,v],[a,b]]=order.slice(i,i+3).map(j=>points[j]);
    const det=(u-x)*(b-z)-(a-x)*(v-z);
    if(Math.abs(det)>1e-8)faces.push([x,z,u-x,v-z,a-x,b-z,det]);
  }
  return (px,pz)=>faces.some(([x,z,u,v,a,b,det])=>{
    const s=((px-x)*b-(pz-z)*a)/det,t=((pz-z)*u-(px-x)*v)/det;
    return s>=-1e-6&&t>=-1e-6&&s+t<=1.000001;
  });
}
for(const key of ['maker','bike']){
  const link=item('collar-'+key);
  assert.equal(link.children.length,1,key+' 应为一体灯壳，不可设置中央环或径向支架');
  const shell=nodes[link.children[0]],covers=shellCoverage(shell);
  for(const side of [-1,1]){
    for(let j=0;j<=40;j++){
      const t=j/40;
      for(const offset of [-.09,0,.09])
        assert.ok(covers(side*(1.47*t+offset),1.47*(1-t)+offset),key+' 两发光面间的金属过渡断开');
    }
  }
  for(let j=0;j<72;j++){
    const a=j*Math.PI/36;
    for(const r of [0,.38,.48,.53,.59])
      assert.ok(!covers(r*Math.cos(a),r*Math.sin(a)),key+' 柱周不可有灯壳或金属环');
  }
  for(let z=-.6;z>-1.85;z-=.05)assert.ok(!covers(0,z),key+' 缺口应开放');
  for(const [i,[x,z]] of [[0,1.47],[1.47,0],[-1.47,0]].entries()){
    const lamp=item('pendant-'+key+'-'+(i+1));
    assert.equal(parts(lamp,'独立吊线').length,3);
    const disk=parts(lamp,'暖光圆形扩散面')[0];
    assert.ok(Math.hypot(lamp.matrix[12]-link.matrix[12]-x,lamp.matrix[14]-link.matrix[14]-z)<.001);
    assert.ok(Math.hypot(disk.matrix[12],disk.matrix[14])<.001);
  }
}
console.log('通过 VIP 桌椅、环柱桌和两组吊灯的连体灯壳、开放缺口、柱面净距及 T 形灯位');
// Verify exported geometry and placement against the exhibit photos.
const photos=new Set();
const samples=nodes.filter(n=>/^(hub-|print-|floor-)/.test(n.extras?.itemId||'')&&n.extras.itemId!=='print-chairs');
function triangleCount(n){
  const primitives=meshes[n.mesh]?.primitives??[];
  return primitives.reduce((sum,p)=>sum+accessors[p.indices??p.attributes.POSITION].count/3,0)
    +(n.children??[]).reduce((sum,i)=>sum+triangleCount(nodes[i]),0);
}
for(const id of ['bambu','blocks','castle','temple','river','studio','turbine','radio','tank']){
  const node=item('hub-'+id);
  assert.ok(node&&triangleCount(node)>50,id);
  const [x,y,z]=node.matrix.slice(12,15);
  assert.ok(Math.abs(y-1.025)<.001,id);
  const dx=x-1.25, dz=z+.05;
  const inset=(Math.SQRT2-Math.abs(dx)-dz)/Math.SQRT2;
  assert.ok(Math.abs(inset-.30)<.001,id+' 偏离柜边');
}
for(const node of samples)for(const id of node.extras.photos)photos.add(id);
for(let i=68;i<=73;i++){
  assert.ok(photos.has('P'+i));
  for(const dir of ['photos','photos/thumbs'])assert.ok(readFileSync(new URL(dir+'/P'+i+'.jpg',import.meta.url)).length>1000);
}
const [tx,,tz]=item('print-round').matrix.slice(12,15);
for(const id of ['rose','indigo','vases','mech','jet','toys','fruit','pots','cakes','sweets','minis','shell']){
  const obj=item('print-'+id);
  const [x,y,z]=obj.matrix.slice(12,15);
  assert.ok(Math.hypot(x-tx,z-tz)<.82&&Math.abs(y-.78)<.001&&triangleCount(obj)>50,id);
}
for(const id of ['floor-spools','floor-proofs'])assert.equal(item(id).matrix[13],0);
assert.deepEqual(item('print-neon').matrix.slice(12,15),[-2.9,1.24,-6.5]);
console.log('通过 P68–P73 照片、岛柜展品、霓虹柱与样品台、地面陈列');

// The entry runs along X. Check exported geometry instead of layout constants.
const sign=item('purple').matrix;
assert.ok(Math.abs(sign[0])<1e-5&&Math.abs(sign[2])>.999,'紫色横条应垂直于入口');
const wood=item('wood');
const panel=wood.children.map(i=>nodes[i].matrix).find(m=>m?.[0]>2&&m[5]>2&&m[10]<.1);
const column=item('booth-column');
const post=column.children.map(i=>nodes[i].matrix).find(m=>m?.[5]>4);
const [cx,,cz]=column.matrix.slice(12,15);
const wm=wood.matrix;
const localX=(cx-wm[12])*wm[0]+(cz-wm[14])*wm[2];
const localZ=(cx-wm[12])*wm[8]+(cz-wm[14])*wm[10];
const dx=panel[12]-panel[0]/2-localX;
const dz=Math.max(0,Math.abs(localZ-panel[14])-panel[10]/2);
assert.ok(dx>0&&Math.abs(Math.hypot(dx,dz)-post[0]/2)<.001,'圆柱必须紧贴竹板自由端');
const cm=counter.matrix;
const worldEdge=footprint.map(([x,z])=>[cm[0]*x+cm[8]*z,cm[2]*x+cm[10]*z]);
for(let i=0;i<4;i++){
  const chair=item('booth-chair-'+i),m=chair.matrix;
  const seat=chair.children.flatMap(j=>nodes[j].children||[]).map(j=>nodes[j].matrix)
    .find(v=>v?.[0]>.4&&v[10]>.4&&v[5]<.1);
  const x=m[12]-cx,z=m[14]-cz;
  assert.ok(Math.abs(x*m[10]-z*m[8])<.001&&x*m[8]+z*m[10]>0,'椅背朝外');
  const reach=Math.max(...worldEdge.filter(([a,b])=>Math.abs(a*m[10]-b*m[8])<.035)
    .map(([a,b])=>a*m[8]+b*m[10]));
  const overlap=reach-Math.hypot(x,z)+seat[10]/2;
  assert.ok(overlap>.05&&overlap<.23,'椅子 '+i+' 应推入桌沿，实际重叠 '+overlap);
}
console.log('通过紫色吊牌朝向、竹板端点与柱面相切、4 把椅子朝向和座面推入深度');

// Check both support levels and the rack mesh on the printing island.
const island=item('tower-table'),rack=item('filament');
for(const obj of [island,rack,item('tower-1'),item('tower-2'),item('ams-dryer'),item('xtool-1'),item('xtool-2'),item('print-chairs')]){
  assert.ok(Math.abs(obj.matrix[0])<1e-5&&Math.abs(obj.matrix[2])>.999,obj.name+' 应沿场地纵轴');
}
assert.ok(rack.matrix[8]*island.matrix[8]<0&&rack.matrix[12]<island.matrix[12]);
function surfaceHeight(name){
  const top=parts(island,name)[0];
  return top.matrix[13]+Math.max(...vertices(top,[4]).flat());
}
const low=surfaceHeight('拓竹低台'),high=surfaceHeight('设备高台');
assert.ok(high-low>.2);
for(const id of ['tower-1','tower-2','ams-dryer','xtool-1','xtool-2']){
  const obj=item(id);
  assert.ok(Math.abs(obj.matrix[13]-(id.startsWith('tower-')?low:high))<.001,id+' 未贴合台面');
  if(!id.startsWith('xtool-'))assert.equal(parts(obj,'料盘 ').length,4);
}
assert.ok(Math.abs(item('laser').matrix[0])>.999,'横式 xTool 应沿后窗摆放');
const rackPoints=rack.children.flatMap(i=>vertices(nodes[i],[0,4,8]));
for(let level=0;level<6;level++){
  const base=.105+level*.318;
  const points=rackPoints.filter(([x,y])=>Math.abs(x)<.54&&y>base+.013&&y<base+.25);
  if(level===0||level===5){
    const tilt=level===5?.34:0;
    const labels=points.filter(([,y,z])=>Math.abs((y-base)*Math.cos(tilt)+z*Math.sin(tilt)-.197)<.001&&z>.145);
    assert.equal(new Set(labels.map(([x])=>x.toFixed(3))).size,14,'上下层各 7 个盒标');
    assert.ok(points.length<1000);
  }else{
    assert.ok(points.length>2000,'中间 4 层应有线盘');
    for(let j=0;j<10;j++)assert.ok(points.some(([x,y])=>Math.abs(x-(-.465+j*.103))<.05&&y>base+.207),'线盘缺失');
  }
}
console.log('通过打印岛纵向、高低台贴合、供料舱、横式 xTool 和六层耗材架');

// Check the common edge and column clearance of the P68 curved desks.
{
  function topPoints(id){
    const parent=item(id), slab=parts(parent,'连续弧形桌面')[0];
    assert.ok(slab,id+' 缺少弧形桌面');
    const xyz=vertices(slab,[0,4,8]);
    const height=Math.max(...xyz.map(v=>v[1]));
    assert.ok(Math.abs(height+slab.matrix[13]+parent.matrix[13]-.78)<.001);
    return xyz.filter(v=>Math.abs(v[1]-height)<1e-5).map(([x,,z])=>[
      parent.matrix[12]+parent.matrix[0]*x+parent.matrix[8]*z,
      parent.matrix[14]+parent.matrix[2]*x+parent.matrix[10]*z
    ]);
  }
  const left=topPoints('round-desk'),right=topPoints('print-round');
  const seam=left.filter(([x,z])=>right.some(([u,v])=>Math.hypot(x-u,z-v)<.001));
  assert.ok(seam.some(([x,z])=>seam.some(([u,v])=>Math.hypot(x-u,z-v)>.9)),'工作桌和展示台需要整段拼接');
  const pole=item('print-neon').matrix;
  const radius=Math.min(...right.map(([x,z])=>Math.hypot(x-pole[12],z-pole[14])));
  assert.ok(radius>=.38&&radius<.4,'展示台内弧应贴近霓虹柱');
  const gap=Math.min(...left.map(p=>p[0]))-item('vip-screen').matrix[12];
  assert.ok(gap>.45&&gap<.9,'检查工作桌与折屏间距');
  console.log('通过霓虹柱弧桌共边、台面高度、柱面及折屏间距');
}

// P76 and P77 identify the exhibits with curved cages and chambers.
const neon=item('print-neon'),mill=item('printer');
assert.equal(neon.extras.photos[0],'P76');
assert.equal(mill.extras.photos[0],'P77');
assert.equal(parts(neon,'1/1 弧形灯管').length,3);
assert.equal(parts(neon,'模速空间 · Shanghai Foundation Model Innovation Center').length,1);
const grid=vertices(parts(neon,'环柱方格铁丝网')[0]);
assert.ok(grid.length>10000&&grid.every(([x,z])=>Math.abs(Math.hypot(x,z)-.387)<.002));
const curved=vertices(parts(mill,'圆弧透明舱门')[0]);
assert.ok(curved.some(([x,z])=>Math.abs(x)<.005&&z>.25)&&curved.some(([x,z])=>x<-.25)&&curved.some(([x,z])=>x>.25));
assert.ok(mill.name.includes('Xmachine')&&mill.name.includes('五轴'));
console.log('通过 P76 霓虹网柱和 P77 Xmachine 圆弧舱关联');

// Looking from -X in P75, left is -Z. Keep the rack separate from the desk and crate.
const grayMachine=item('tower-2').matrix;
const rackLead=grayMachine[12]-rack.matrix[12];
const rackLeft=grayMachine[14]-rack.matrix[14];
assert.ok(rackLead>.74&&rackLead<1.2&&rackLeft>.58&&rackLeft<1.1,'料架应在灰机左前方');
assert.ok(rack.matrix[12]-.265>item('printer-base').matrix[12]+.75,'脚轮底座与木箱相交');
assert.ok(Math.max(...rackPoints.map(p=>p[1]))>1.9,'P74 应能看到架顶');
const roll=item('stage-roll'),links=item('stage-links');
for(const obj of [roll,links]){
  assert.ok(obj.matrix[8]<-.99&&Math.abs(obj.matrix[12]-11.92)<.04,'互动墙应朝向圆墩');
  assert.ok(Math.abs(obj.matrix[14]-item('stools').matrix[14])<2.6);
  assert.deepEqual(obj.extras.photos,['P78','P80']);
}
assert.ok(links.matrix[14]-roll.matrix[14]>1.2,'纸卷在左，资源链接在右');
assert.ok(vertices(parts(roll,'涂鸦纸卷')[0]).some(([,z])=>z>.1),'纸卷末端应卷曲');
const pegA=item('wood-main'),pegB=item('wood-side');
assert.ok(Math.abs(pegA.matrix[8]*pegB.matrix[8]+pegA.matrix[10]*pegB.matrix[10])<.001);
for(const board of [pegA,pegB]){
  const m=board.matrix;
  assert.equal(board.extras.photos[0],'P79');
  const offset=(wm[12]-m[12])*m[8]+(wm[14]-m[14])*m[10];
  assert.ok(Math.abs(offset-(board===pegA?1.12:.96))<.015,'洞洞板应贴合竹墙并朝内');
  assert.ok(board.children.some(i=>vertices(nodes[i],[0]).length>4000),'缺少密集孔阵列');
}
const bench=item('wood-tables'),unit=item('wood-printer').matrix;
const upper=bench.children.map(i=>nodes[i].matrix).find(m=>m?.[0]>.5&&m[5]<.05&&m[13]>.75);
assert.ok(Math.abs(upper[13]+upper[5]/2-unit[13])<.001,'打印机应落在高台上');
for(const j of [0,2])assert.ok(Math.abs(bench.matrix[12+j]+upper[12]*bench.matrix[j]-unit[12+j])<.01);
console.log('通过 pic6 料架与灰机错位、卷纸和公告板左右顺序、竹墙双板与打印机支承');

const jetDisplay=item('print-jet');
assert.equal(jetDisplay.extras.photos[0],'P81');
assert.equal(item('print-mech').extras.photos[0],'P81');
assert.ok(Math.abs(jetDisplay.matrix[12]-item('print-mech').matrix[12])<.4);
const standParts=parts(jetDisplay,'Display stand'),jetParts=parts(jetDisplay,'Red shuttle');
assert.equal(standParts.length,1);
assert.equal(jetParts.length,1);
assert.ok(!parts(jetParts[0],'Display stand').length&&triangleCount(jetParts[0])>1500);
console.log('通过 P81 飞机与机甲相邻、机身和展架可独立移动');
