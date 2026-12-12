// Share the workbench canvas and model with a separate perspective camera.
window.createVisit=({T,host,renderer,scene,entry,controls,highWalls,items,resize,ground})=>{
  const $=id=>document.getElementById(id);
  const dialog=$('visit'),canvas=renderer.domElement,screen=$('street-view');
  const camera=new T.PerspectiveCamera(52,1,.035,90);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const keys=new Set(),held=new Map(),prior=new Map();
  const destination=items.get('entrance-sign').position;
  const end=houseEntryPath.landing(destination);
  const clamp=T.MathUtils.clamp;
  let state='closed',yaw=0,pitch=0,raf=0,previous=0,drag=null,startTime=0;
  camera.rotation.order='YXZ';
  scene.add(entry.surroundings);
  const blockers=[];
  function measure(){
    blockers.length=0;
    const inspect=m=>{
      if(!m.isMesh||m.material.transparent)return;
      const box=new T.Box3().setFromObject(m);
      if(box.max.y<.23||box.min.y>1.61||box.max.x-box.min.x>7)return;
      blockers.push(box.expandByScalar(.155));
    };
    for(const obj of items.values()){
      obj.updateMatrixWorld(true);obj.traverse(inspect);
    }
    for(const [x,z] of [[-4.35,1.55],[-2.9,-6.5],[3.06,-7.6],[3.65,8.65],[-5.5,8.7],[-9.6,-8.9]]){
      blockers.push(new T.Box3(new T.Vector3(x-.49,0,z-.49),new T.Vector3(x+.49,4,z+.49)));
    }
  }
  function draw(){
    camera.rotation.set(pitch,yaw,0,'YXZ');
    renderer.render(scene,camera);
  }
  function phase(next){
    state=dialog.dataset.phase=next;
    $('enter').hidden=next!=='street';$('skip').hidden=next!=='entering';
    $('walk-ui').hidden=next!=='walk';$('again').hidden=next!=='walk';
  }
  const {duration}=houseEntryPath;
  function pose(seconds){
    houseEntryPath.pose(camera,seconds,end,entry.open);
    yaw=camera.rotation.y;pitch=camera.rotation.x;
    draw();
  }
  function fit(){
    if(!dialog.open)return;
    const w=screen.clientWidth,h=screen.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    if(state==='street')pose(0);else draw();
  }
  function finish(){
    cancelAnimationFrame(raf);raf=0;
    phase('walk');pose(duration);screen.focus({preventScroll:true});
  }
  function frame(now){
    raf=0;
    if(state==='entering'){
      const seconds=(now-startTime)/1000;
      if(seconds>=duration||reduced.matches){finish();return}
      pose(seconds);raf=requestAnimationFrame(frame);return;
    }
    if(state!=='walk')return;
    const dt=clamp((now-previous)/1000,0,.085);previous=now;
    const active=new Set([...keys,...held.values()]);
    const axis=(a,b)=>Number(active.has(a))-Number(active.has(b));
    const f=axis('KeyW','KeyS')+axis('ArrowUp','ArrowDown'),r=axis('KeyD','KeyA');
    yaw+=axis('ArrowLeft','ArrowRight')*dt*1.64;
    const speed=dt*2.35/Math.max(1,Math.hypot(f,r));
    move(r*speed,f*speed);draw();
    if(active.size)raf=requestAnimationFrame(frame);
  }
  function move(right,forward){
    const p=camera.position,c=Math.cos(yaw),s=Math.sin(yaw);
    const free=(x,z)=>Math.abs(x)<11.62&&z<9.62&&z>-9.62&&
      !(z>8.68&&Math.abs(Math.abs(x)-1.13)<.25)&&
      !blockers.some(({min,max})=>x>min.x&&x<max.x&&z>min.z&&z<max.z);
    const x=p.x+c*right-s*forward,z=p.z-s*right-c*forward;
    if(free(x,p.z))p.x=x;
    if(free(p.x,z))p.z=z;
  }
  function wake(){if(!raf){previous=performance.now();raf=requestAnimationFrame(frame)}}
  function stop(){keys.clear();held.clear();drag=null;cancelAnimationFrame(raf);raf=0}
  function begin(){
    if(state!=='street')return;
    phase('entering');startTime=performance.now();
    if(reduced.matches)finish();else{$('skip').focus({preventScroll:true});wake()}
  }
  function outside(){
    stop();phase('street');fit();$('enter').focus({preventScroll:true});
  }
  function launch(){
    if(dialog.open)return;
    controls.enabled=false;ground.visible=false;
    for(const {tall} of highWalls)tall.visible=true;
    entry.surroundings.visible=true;
    for(const [key,obj] of items){prior.set(key,obj.visible);obj.visible=true}
    measure();screen.append(canvas);dialog.showModal();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    outside();
  }
  dialog.addEventListener('close',()=>{
    stop();phase('closed');entry.open(0);entry.surroundings.visible=false;
    for(const [key,obj] of items)obj.visible=prior.get(key);
    host.append(canvas);ground.visible=true;controls.enabled=true;
    renderer.shadowMap.autoUpdate=true;renderer.setPixelRatio(Math.min(2,devicePixelRatio));resize();
    $('replay').focus({preventScroll:true});
  });
  new ResizeObserver(fit).observe(screen);
  $('overview').onclick=()=>dialog.close();
  $('again').onclick=outside;$('skip').onclick=finish;$('enter').onclick=begin;
  screen.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    if(state==='street'){begin();return}
    if(state!=='walk')return;
    screen.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.pointerId];
  });
  screen.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag[2])return;
    yaw+=(e.clientX-drag[0])*.004;
    pitch=clamp(pitch+(e.clientY-drag[1])*.004,-1.26,1.26);
    drag[0]=e.clientX;drag[1]=e.clientY;wake();
  });
  screen.addEventListener('lostpointercapture',()=>drag=null);
  screen.addEventListener('wheel',e=>{
    if(state!=='walk')return;
    e.preventDefault();move(0,clamp(-e.deltaY*.003,-.19,.19));wake();
  },{passive:false});
  dialog.addEventListener('keydown',e=>{
    if(state!=='walk'||e.altKey||e.metaKey||e.ctrlKey)return;
    if(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
      e.preventDefault();keys.add(e.code);wake();
    }
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{keys.clear();held.clear();drag=null});
  for(const button of dialog.querySelectorAll('[data-step]')){
    button.onpointerdown=e=>{
      button.setPointerCapture(e.pointerId);held.set(e.pointerId,button.dataset.step);step();
    };
    button.onlostpointercapture=e=>held.delete(e.pointerId);
    button.onclick=e=>{if(e.detail===0)step()};
    function step(){
      const key=button.dataset.step;
      move(key==='KeyD'?.16:key==='KeyA'?-.16:0,key==='KeyW'?.16:key==='KeyS'?-.16:0);wake();
    };
  }
  return {launch,camera,get state(){return state}};
};
