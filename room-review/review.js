(() => {
  const $=id=>document.getElementById(id), photos=ROOM_PHOTOS, items=ROOM_ITEMS;
  let current=photos.find(p=>p.id==='P27'),selected=null,scene=null,inPlan=false,solo=false;
  const opt=(value,label)=>new Option(label,value);
  $('items').add(opt('','全场概览'));
  for(const zone of new Set(items.map(i=>i.zone))){const group=document.createElement('optgroup');group.label=zone;
    for(const i of items.filter(i=>i.zone===zone))group.append(opt(i.id,i.name));$('items').append(group);}
  for(const area of new Set(photos.map(p=>p.zone)))$('areas').add(opt(area,area));
  function refreshPlan(){drawPlan(current,selected,p=>{clearItem();showPhoto(p);},chooseItem);}
  function mode(plan){inPlan=plan||!scene;$('three').hidden=inPlan;$('plan').hidden=!inPlan;$('zooms').hidden=inPlan;
    $('mode2').setAttribute('aria-pressed',inPlan);$('mode3').setAttribute('aria-pressed',!inPlan);
    $('hint').textContent=inPlan?'点选编号查看照片 · 点击色块选择物件':'拖动旋转 · 滚轮缩放 · 点选物件';
    if(inPlan)refreshPlan();else scene.resize();}
  function showPhoto(id){current=photos.find(p=>p.id===id);const p=current;
    $('photo-id').textContent=p.id+' / '+photos.length;$('main-photo').src=p.src;$('main-photo').alt=p.title;$('photo-title').textContent=p.title;
    $('photo-note').textContent=p.note;$('zone').textContent=p.zone;
    document.querySelectorAll('#gallery button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id));if(inPlan)refreshPlan();}
  function clearItem(){if(solo)scene?.isolate(null);solo=false;selected=null;scene?.select(null);$('items').value='';$('item-note').textContent='选取一个模型物件，可查看关联照片或单独旋转检查。';$('export-item').disabled=true;$('isolate').disabled=true;$('isolate').textContent='单独查看物件';}
  function chooseItem(id){if(!id){clearItem();if(inPlan)refreshPlan();return;}
    selected=id;const it=items.find(i=>i.id===id);if(it.zone==='吊顶与挂画'){$('ceiling').checked=true;scene?.showCeiling(true);}$('items').value=id;$('item-note').textContent=it.note+'　关联 '+it.photos.join('、');
    $('export-item').disabled=!scene;$('isolate').disabled=!scene;if(solo)scene.isolate(id);else scene?.select(id);showPhoto(it.photos[0]);}
  function gallery(){const filtered=photos.filter(p=>!$('areas').value||p.zone===$('areas').value);$('gallery').replaceChildren(...filtered.map(p=>{
    const b=document.createElement('button');b.dataset.id=p.id;b.setAttribute('aria-pressed',p.id===current.id);const img=document.createElement('img');img.src=p.thumb;img.loading='lazy';img.alt='';
    const label=document.createElement('small');label.textContent=p.id+' · '+p.title;b.append(img,label);b.onclick=()=>{clearItem();showPhoto(p.id);mode(true);document.querySelector('.bench').scrollIntoView();};return b;}));}
  function step(n){const ids=selected?items.find(i=>i.id===selected).photos:photos.map(p=>p.id);showPhoto(ids[(ids.indexOf(current.id)+n+ids.length)%ids.length]);}
  $('ceiling').onchange=()=>{
    if(solo||items.find(i=>i.id===selected)?.zone==='吊顶与挂画')clearItem();
    scene?.showCeiling($('ceiling').checked);
    if(inPlan)refreshPlan();
  };
  $('previous').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('locate').onclick=()=>mode(true);$('mode2').onclick=()=>mode(true);$('mode3').onclick=()=>mode(false);
  $('reset').onclick=()=>{clearItem();$('ceiling').checked=true;scene?.showCeiling(true);scene?.home();showPhoto('P27');mode(!scene);};
  $('isolate').onclick=()=>{solo=!solo;mode(false);scene.isolate(solo?selected:null);scene.select(selected);$('isolate').textContent=solo?'返回全场':'单独查看物件';};
  $('export-item').onclick=async()=>{
    const it=items.find(i=>i.id===selected);if(!it||!scene)return;
    const asset=scene.model.children.find(n=>n.userData.itemId===it.id).clone();asset.position.set(0,0,0);asset.rotation.y=0;asset.visible=true;
    for(const key of it.lights||[]){
      const light=scene.model.children.find(n=>n.userData.itemId===key).clone();
      light.position.sub(scene.model.children.find(n=>n.userData.itemId===it.id).position);
      light.visible=true;asset.add(light);
    }
    const button=$('export-item');button.disabled=true;
    try{const bytes=await new RoomKit.GLTFExporter().parseAsync(asset,{binary:true});const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
      const link=document.createElement('a');link.href=url;link.download=it.id+'.glb';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
    }catch(error){$('item-note').textContent='导出失败。请重新选择物件后重试。';console.error(error);}
    finally{button.disabled=!selected;}
  };
  $('items').onchange=e=>chooseItem(e.target.value);$('areas').onchange=gallery;$('minus').onclick=()=>scene?.zoom(1/1.22);$('plus').onclick=()=>scene?.zoom(1.22);
  $('open-photo').onclick=()=>{$('light-title').textContent=current.id+' · '+current.title;$('large').src=current.src;$('large').alt=current.title;$('lightbox').showModal();};
  $('close').onclick=()=>$('lightbox').close();
  try{scene=startRoomScene($('three'),chooseItem);window.reviewScene=scene;}catch(err){console.error(err);$('mode3').disabled=true;$('mode3').textContent='3D 暂不可用';}
  clearItem();gallery();showPhoto(current.id);mode(!scene);
  if(scene){
    $('replay').hidden=false;
    $('replay').onclick=()=>{clearItem();mode(false);scene.home();showPhoto('P41');scene.visit.launch()};
    if(!new URLSearchParams(location.search).has('review'))$('replay').click();
  }
})();
