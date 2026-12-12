window.startRoomScene=(host,onPick)=>{
  const {THREE:T,OrbitControls}=RoomKit;
  const scene=new T.Scene();scene.background=new T.Color(0xe8ece5);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;host.append(renderer.domElement);
  const camera=new T.OrthographicCamera(-20,20,15,-15,.05,250);
  const controls=new OrbitControls(camera,renderer.domElement);controls.minPolarAngle=.05;controls.maxPolarAngle=Math.PI*.48;controls.maxZoom=300;controls.minZoom=.55;
  const {root,highWalls,entry}=makeArchitecture();const model=new T.Group();model.name='模速第三空间';scene.add(model);model.add(root);
  const items=new Map();for(const it of ROOM_ITEMS){
    const g=makeRoomItem(T,it.type)||makeExhibit(T,it.type,it)||makeArchitecturalItem(it.type)||newFixture(T,it);
    if(it.id==='wood')g.scale.x=-1;
    if(it.zone==='吊顶与挂画')g.traverse(m=>m.castShadow=false);
    if(!g.children.length)throw new Error('缺少模型 '+it.type);g.position.set(it.x,it.y,it.z);g.rotation.y=T.MathUtils.degToRad(it.rotation);g.name=it.name;
    g.userData={itemId:it.id,photos:it.photos};items.set(it.id,g);model.add(g);
  }
  const ground=new T.Mesh(new T.PlaneGeometry(250,250),new T.ShadowMaterial({opacity:.17}));ground.rotation.x=-Math.PI/2;ground.position.y=-.44;ground.receiveShadow=true;scene.add(ground);
  scene.add(new T.HemisphereLight(0xfffcf0,0xd7dacc,1.55));
  const sun=new T.DirectionalLight(0xfffbf2,1.75);sun.position.set(-14,37,16);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-21,right:21,top:21,bottom:-21,far:85});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00021;sun.shadow.normalBias=.012;scene.add(sun);
  let ceiling=true;
  const overhead=ROOM_ITEMS.filter(i=>i.zone==='吊顶与挂画').map(i=>items.get(i.id));
  function showCeiling(value){ceiling=value;if(!isolated)for(const o of overhead)o.visible=value;draw();}
  let isolated=false,selection=null,outline=null,span=27;const tmp=new T.Vector3();
  function draw(){if(!controls.enabled||!host.clientWidth||!host.clientHeight)return;const v=tmp.copy(camera.position).sub(controls.target);
    for(const {side,tall} of highWalls)tall.visible=side==='front'?v.z<0:side==='back'?v.z>=0:side==='right'?v.x<0:v.x>=0;
    renderer.render(scene,camera);}
  function resize(){if(!controls.enabled)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);const aspect=w/h;
    const height=Math.max(span,34/aspect);camera.left=-height*aspect/2;camera.right=-camera.left;camera.top=height/2;camera.bottom=-camera.top;camera.updateProjectionMatrix();draw();}
  function home(){controls.target.set(0,.55,0);camera.position.set(25,35.905,25);camera.zoom=1;camera.updateProjectionMatrix();controls.update();resize();}
  function select(id){selection=id;if(outline){scene.remove(outline);outline.geometry.dispose();outline.material.dispose();outline=null;}
    if(id&&!isolated){outline=new T.BoxHelper(items.get(id),0xc45f32);scene.add(outline);}draw();}
  const stationIds=new Set(ROOM_ITEMS.filter(i=>i.station).map(i=>i.id));
  const counterIds=new Set(ROOM_ITEMS.filter(i=>i.id==='round-desk'||(i.id.startsWith('print-')&&i.type.startsWith('sample-')&&i.id!=='print-neon')).map(i=>i.id));
  function isolate(id){
    const lights=ROOM_ITEMS.find(it=>it.id===id)?.lights;
    const lamp=lights||id?.startsWith('pendant-');
    controls.maxPolarAngle=lamp?Math.PI*.92:Math.PI*.48;
    ground.visible=!lamp;
    isolated=!!id;root.visible=!id;for(const [k,g] of items)g.visible=!id||k===id||lights?.includes(k)||
      (id==='wood'&&k.startsWith('wood-'))||(id==='stools'&&k.startsWith('stage-'))||
      (id==='tower-table'&&stationIds.has(k))||
      (id==='kiosk'&&k.startsWith('hub-'))||
      (id==='print-round'&&counterIds.has(k));select(id);
    if(id){
      const bounds=new T.Box3().setFromObject(items.get(id));
      if(id==='stools')for(const key of ['stage-roll','stage-links'])bounds.expandByObject(items.get(key));
      if(lights)for(const key of lights)bounds.expandByObject(items.get(key));
      if(id==='tower-table')for(const key of stationIds)bounds.expandByObject(items.get(key));
      if(id==='print-round')for(const key of counterIds)bounds.expandByObject(items.get(key));
      const center=bounds.getCenter(new T.Vector3());
      const item=items.get(id);
      const view=new T.Vector3(3,4,15);
      if(id==='wood')view.set(12,4,11);
      if(id==='stools')view.set(-12,7,8);
      if(id==='tower-table')view.set(-6,5,15);
      if(id==='print-neon')view.set(0,0,15);
      if(id==='print-jet')view.set(-6,6,-15);
      if(id==='printer')view.set(5,4,15);
      if(id==='coffee')view.set(2,2.7,15);
      if(id==='kiosk')view.set(-5,3,15);
      if(id==='print-round')view.set(-1,12,12);
      if(lamp)view.set(5,-6,10);
      if(lights)view.set(0,-14,6);
      if(id.startsWith('speaker-'))view.set(10,3,12);
      if(id==='resin')view.set(-8,13,-9);
      if(id==='vip-screen')view.set(15,3,3);
      if(id==='shelf')view.set(2,1,14);
      view.applyAxisAngle(new T.Vector3(0,1,0),item.rotation.y);
      controls.target.copy(center);camera.position.copy(center).add(view);

      camera.lookAt(center);camera.updateMatrixWorld();
      const projected=bounds.applyMatrix4(camera.matrixWorldInverse).getSize(new T.Vector3());
      camera.zoom=Math.min(300,.82*Math.min(camera.right*2/projected.x,camera.top*2/projected.y));camera.updateProjectionMatrix();controls.update();draw();}
    else {showCeiling(ceiling);home();}}
  function zoom(factor){camera.zoom=T.MathUtils.clamp(camera.zoom*factor,.55,300);camera.updateProjectionMatrix();draw();}
  function orbit(horizontal,vertical){const s=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));s.theta+=horizontal;s.phi=T.MathUtils.clamp(s.phi+vertical,.05,Math.PI*.48);camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(s));controls.update();}
  let down=null;renderer.domElement.addEventListener('pointerdown',e=>{if(!controls.enabled)return;down=[e.clientX,e.clientY];});
  renderer.domElement.addEventListener('pointerup',e=>{if(!controls.enabled||!down||isolated||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
    const r=host.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},camera);
    const hit=ray.intersectObjects([...items.values()].filter(o=>o.visible),true).find(v=>!v.object.material?.transparent);if(!hit)return;
    let g=hit.object;while(g&&!g.userData.itemId)g=g.parent;if(g)onPick(g.userData.itemId);});
  host.addEventListener('keydown',e=>{const pairs={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]};if(pairs[e.key]){e.preventDefault();orbit(...pairs[e.key]);}});
  controls.addEventListener('change',draw);new ResizeObserver(resize).observe(host);home();
  const visit=createVisit({T,host,renderer,scene,entry,controls,highWalls,items,resize,ground});
  return {visit,showCeiling,select,isolate,zoom,home,resize,model,renderer,draw};
};
