// Keep P76 and P77 IDs stable for photo associations and selection.
window.makePicFive=(g,it,h)=>{
  const {T,part,box,cylinder,group,surface,label,panel,tube,maple}=h;
  const pi=Math.PI;
  if(it.type==='sample-neon'){
    // Use one mesh with separate radii for horizontal and vertical galvanized wires.
    const points=[],indices=[],n=144,rows=133;
    const start=-.42,height=2.22;
    function strip(a,y,b,z,r){
      const i=points.length/3;
      for(const [angle,v] of [[a,y],[b,y],[b,z],[a,z]])points.push(r*Math.sin(angle),v,r*Math.cos(angle));
      indices.push(i,i+1,i+2,i,i+2,i+3);
    }
    for(let j=0;j<n;j++){
      const a=j*2*pi/n,b=(j+1)*2*pi/n;
      strip(a,start,a+.0038,start+height,.386);
      for(let row=0;row<=rows;row++){
        const y=start+height*row/rows;
        strip(a,y,b,y+.00135,.387);
      }
    }
    const grid=new T.BufferGeometry();
    grid.setAttribute('position',new T.Float32BufferAttribute(points,3));
    grid.setIndex(indices);grid.computeVertexNormals();
    const mesh=part(g,grid,new T.MeshStandardMaterial({color:0x88817a,metalness:.28,roughness:.62,side:T.DoubleSide}),0,0,0);
    mesh.name='环柱方格铁丝网';mesh.castShadow=false;
    cylinder(g,0,start+height/2,0,.76,height,.76,'#e6ded1',96).name='灯牌内衬';
    function lettering(key,y,width,high,draw){
      const w=1536,hh=Math.round(w*high/width);
      const mat=surface(key,w,hh,ctx=>{
        ctx.clearRect(0,0,w,hh);ctx.lineJoin='round';ctx.lineCap='round';
        ctx.textBaseline='middle';ctx.textAlign='center';
        ctx.shadowColor='#008aff';ctx.shadowBlur=42;ctx.fillStyle='#71eaff';ctx.strokeStyle='#008cef';
        draw(ctx,w,hh);
      },'#ffffff',true);
      mat.transparent=true;mat.depthWrite=false;mat.emissiveIntensity=.7;
      const angle=width/.407;
      const obj=part(g,new T.CylinderGeometry(.407,.407,high,100,1,true,-angle/2,angle),mat,0,y,0);
      obj.castShadow=false;obj.name=key;
    }
    lettering('House',.81,1.02,.396,(ctx,w,d)=>{
      ctx.font='bold 462px Arial';ctx.lineWidth=29;ctx.strokeText('House',w/2,d*.53,w*.89);
      ctx.strokeStyle='#54e9ff';ctx.lineWidth=13;ctx.strokeText('House',w/2,d*.53,w*.89);
    });
    lettering('模速空间 · Shanghai Foundation Model Innovation Center',.333,1.045,.395,(ctx,w,d)=>{
      ctx.font='bold 182px "PingFang SC", sans-serif';
      for(const [i,t] of ['模速','空间'].entries()){
        ctx.lineWidth=14;ctx.strokeText(t,279,180+i*187,374);
        ctx.lineWidth=6;ctx.strokeStyle='#54dcff';ctx.strokeText(t,279,180+i*187,374);ctx.strokeStyle='#008cef';
      }
      ctx.textAlign='left';ctx.font='bold 130px Arial';ctx.lineWidth=5;
      for(const [i,t] of ['Shanghai','Foundation Model','Innovation Center'].entries()){
        ctx.strokeText(t,491,146+i*132,955);ctx.fillText(t,491,146+i*132,955);
      }
    });
    const light=new T.MeshBasicMaterial({color:0x52dfff}),aura=new T.MeshBasicMaterial({color:0x039bff,transparent:true,opacity:.22,depthWrite:false});
    const at=(a,y)=>[.413*Math.sin(a),y,.413*Math.cos(a)];
    const tracks=[[at(-1.17,1.112),at(-1.17,1.363)],Array.from({length:17},(_,i)=>at(-1.17+2.34*i/16,1.077+.178*i/16)),[at(1.17,1.216),at(1.17,.99)]];
    for(const line of tracks)for(const [radius,mat] of [[.009,light],[.019,aura]]){
      const track=tube(g,line,radius,mat);track.castShadow=false;track.name=mat===light?'1/1 弧形灯管':'灯管光晕';
    }
    return true;
  }
  if(it.type!=='xmachine')return false;
  // The curved chamber, base, console and top exhibits are separate parts.
  const dark='#303339',black='#161b24',metal='#818a98',orange='#e0752d';
  const steel=new T.MeshStandardMaterial({color:0xa5adb6,metalness:.4,roughness:.38});
  const windowMat=new T.MeshStandardMaterial({color:0x8dbcef,transparent:true,opacity:.23,depthWrite:false,roughness:.16,side:T.DoubleSide});
  const blue=new T.MeshBasicMaterial({color:0x90ceff});
  const body=group(g,0,.064,0);body.name='Xmachine 主机';
  const b=(...p)=>box(body,...p),c=(...p)=>cylinder(body,...p);
  for(const x of [-.335,0,.335])box(g,x,.025,0,.082,.05,.696,maple);
  box(g,0,.057,0,.907,.014,.693,maple);
  for(const x of [-.314,.305])box(g,x,.087,.309,.101,.046,.067,maple);
  const cx=-.133,cz=.0415,r=.2655;
  for(const y of [.031,.549]){
    b(0,y,-.13275,.797,.062,.3485,dark);
    c(cx,y,cz,2*r,.062,2*r,dark,72);
    b(.255,y,-.019,.287,.062,.461,dark);
  }
  b(-.378,.29,-.132,.041,.46,.34,dark);
  b(-.128,.29,-.282,.502,.467,.05,'#536278');
  b(.112,.29,-.109,.039,.467,.31,metal);
  for(const x of [cx-r+.02,cx+r-.02])b(x,.29,cz,.039,.464,.04,black);
  for(const y of [.068,.512]){
    const rim=part(body,new T.CylinderGeometry(r,r,.012,72,1,true,-pi/2,pi),orange,cx,y,cz);
    rim.name='橙色密封边';
  }
  const door=part(body,new T.CylinderGeometry(.26,.26,.432,72,1,true,-pi/2,pi),windowMat,cx,.29,cz);
  door.castShadow=false;door.name='圆弧透明舱门';
  for(const y of [.143,.427])b(.12,y,.091,.022,.081,.026,steel);
  for(let j=0;j<11;j++)b(-.262,.313+j*.016,-.248,.174,.007,.015,metal);
  b(-.032,.314,-.242,.212,.242,.037,steel);
  b(-.032,.344,-.218,.184,.066,.016,black);
  b(cx,.49,-.047,.412,.009,.028,blue);
  const backlit=surface('加工舱内壁',256,256,ctx=>{
    const wash=ctx.createLinearGradient(0,0,0,256);
    wash.addColorStop(0,'#87bbff');wash.addColorStop(.34,'#405981');wash.addColorStop(1,'#252930');
    ctx.fillStyle=wash;ctx.fillRect(0,0,256,256);
  },'#435f81',true);
  panel(body,-.128,.29,-.256,.47,.435,backlit);
  b(-.25,.479,-.209,.198,.008,.016,blue);
  c(-.296,.223,-.199,.137,.07,.137,steel,36).rotation.x=pi/2;
  c(-.296,.223,-.16,.098,.01,.098,black,36).rotation.x=pi/2;
  for(let i=0;i<4;i++)b(-.187,.159,.018+i*.019,.084,.003,.005,metal);
  for(let j=-7;j<=7;j++){
    const len=.15+Math.sqrt(Math.max(0,.22**2-(j*.028)**2));
    b(cx+j*.028,.066,.024,.009,.004,len,'#565e6a');
  }
  c(cx,.092,.027,.202,.061,.202,metal,48);
  c(cx,.133,.027,.187,.021,.187,steel,48);
  const vise=group(body,cx,.146,.027);vise.rotation.y=-.43;
  box(vise,0,.012,0,.143,.024,.122,metal);
  for(const side of [-1,1]){
    box(vise,side*.046,.039,0,.03,.038,.114,steel);
    box(vise,side*.032,.053,0,.007,.013,.107,dark);
  }
  b(.26,.29,-.056,.277,.488,.49,'#42454b');
  b(.26,.178,.195,.264,.232,.055,black);
  const consolePanel=group(body,.26,.407,.195);consolePanel.rotation.x=-.154;
  box(consolePanel,0,0,0,.269,.213,.039,dark);
  box(consolePanel,0,0,.021,.239,.18,.01,'#101d29');
  for(let j=0;j<5;j++){
    box(consolePanel,-.061,.056-j*.026,.027,.084,.004,.002,j%2?steel:blue);
    box(consolePanel,.058,.056-j*.026,.027,.055,.004,.002,metal);
  }
  for(const [x,y,d,col] of [[.193,.128,.064,steel],[.19,.237,.026,black],[.255,.237,.026,metal],[.325,.237,.044,'#d13623']]){
    c(x,y,.237,d,.028,d,col,24).rotation.x=pi/2;
    c(x,y,.252,d*.61,.005,d*.61,col===steel?black:col,24).rotation.x=pi/2;
  }
  for(let i=0;i<8;i++)b(.267+(i%4)*.023,.119+Math.floor(i/4)*.028,.224,.015,.014,.006,i%3?orange:blue);
  for(let i=0;i<6;i++)b(.399,.183+i*.013,-.043,.002,.006,.104,black);
  const stand=group(body,-.214,.58,-.005);stand.rotation.y=.145;
  box(stand,0,.009,0,.231,.018,.118,steel);
  box(stand,0,.171,0,.204,.309,.009,black);
  const poster=surface('Xmachine 展签',360,540,ctx=>{
    ctx.textAlign='center';ctx.fillStyle='white';ctx.font='bold 26px Arial';ctx.fillText('Xhorse 3D',180,51);
    ctx.font='bold 44px Arial';ctx.fillText('Xmachine',180,119);
    ctx.font='19px sans-serif';ctx.fillText('桌面五轴加工中心',180,159);
    ctx.fillStyle='#697687';ctx.fillRect(52,221,258,171);ctx.fillStyle='#202432';ctx.fillRect(66,239,131,140);
    ctx.fillStyle='#a4c6e4';ctx.fillRect(215,237,79,73);ctx.fillRect(98,323,65,34);
    ctx.fillStyle='#ef8741';ctx.fillRect(63,229,137,5);ctx.fillRect(222,338,15,15);
    ctx.fillStyle='white';ctx.font='20px Arial';ctx.fillText('5-AXIS CNC',180,476);
  },'#222533');
  panel(stand,0,.17,.006,.201,.307,poster);
  b(.041,.602,.066,.266,.044,.18,orange);
  b(.041,.626,.066,.247,.004,.161,'#bc531b');
  b(.035,.635,.071,.214,.013,.112,'#ede7d6').rotation.y=.14;
  b(.273,.617,-.106,.195,.074,.153,'#c0a078');
  return window.batchFixture(g,h);
};
