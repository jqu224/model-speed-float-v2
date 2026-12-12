// P41 faces the street, P03 faces indoors. Local +Z points to the sidewalk at world Z=10.
window.buildFrontage=(T,front,box)=>{
  const solid=color=>new T.MeshStandardMaterial({color,roughness:.68});
  const ink=solid(0x292d32),steel=solid(0x494849),edge=solid(0x8a8179);
  const glass=new T.MeshStandardMaterial({color:0x6d8895,roughness:.19,opacity:.27,transparent:true,depthWrite:false});
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  };
  function graphic(parent,name,x,y,z,w,h,paint){
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=Math.round(1024*h/w);
    const ctx=canvas.getContext('2d');
    ctx.scale(1.024,canvas.height/1000);ctx.textAlign='center';ctx.textBaseline='middle';
    const text=(str,px,py,size,color='#fffdf5',weight=700)=>{
      ctx.save();ctx.translate(px,py);ctx.scale(1,w/h);
      ctx.font=weight+' '+size+'px "PingFang SC", system-ui, sans-serif';ctx.fillStyle=color;
      ctx.fillText(str,0,0,965);ctx.restore();
    };
    paint(ctx,text);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    m.renderOrder=3;m.position.set(x,y,z);m.name=name;parent.add(m);return m;
  }
  function makeStreet(){
    const street=new T.Group();street.position.z=10;
    box(street,0,-.059,4.09,36,.1,8.18,solid(0xb7b0a6));
    const grout=solid(0x928b81);
    for(let i=-17;i<=17;i++)box(street,i*.64,-.008,4,.009,.002,8,grout);
    for(let i=1;i<=12;i++)box(street,0,-.008,i*.64,24,.002,.009,grout);
    const stone=solid(0xa2988e);
    for(let i=-5;i<=5;i++)box(street,i*2.2,6.32,-.06,2.18,3.56,.32,i%2?steel:stone);
    box(street,0,4.57,.15,26,.15,.65,steel);
    box(street,0,4.62,.48,26,.024,.02,edge);
    for(let i=0;i<4;i++){
      const seat=group(street,-4.88+i*.848,0,.47);
      const cloth=solid(i%2?0xe57998:0x4d70b1);
      box(seat,0,.35,.08,.61,.042,.43,cloth).rotation.x=-.07;
      box(seat,0,.576,-.178,.61,.048,.596,cloth).rotation.x=1.18;
      for(const s of [-1,1])for(const d of [-1,1])
        box(seat,s*.245,.186,.046,.026,.609,.026,ink).rotation.x=d*.95;
    }
    for(const x of [-4.456,-2.76]){
      box(street,x,.158,.705,.26,.3,.3,edge);box(street,x,.322,.705,.33,.032,.36,stone);
    }
    const board=group(street,1.754,0,.49);board.rotation.x=-.16;
    box(board,0,.331,0,.512,.68,.044,solid(0xdcb17c));
    graphic(board,'宠物等候牌',0,.345,.025,.481,.442,(c,t)=>{
      t('U・ᴥ・U',500,213,176,'#483224');t('狗狗位',500,610,132,'#483224');t('Dog Parking',500,834,84,'#483224');
    });
    return street;
  }
  // The game GLB already contains the facade and both hinged door leaves.
  if(!front)return makeStreet();
  const portal=group(front);portal.name='1/1 House 临街入口';
  box(portal,0,3.61,0,2.57,1.86,.22,ink);
  box(portal,0,2.69,.138,2.71,.065,.53,steel);
  box(portal,0,2.676,.395,2.72,.021,.03,edge);
  graphic(portal,'门头灯字',0,3.57,.117,2.32,1.5,(c,text)=>{
    text('模速空间    |    1/1 House',500,172,69);
    c.strokeStyle='#ecffff';c.lineWidth=21;c.beginPath();
    c.moveTo(132,420);c.lineTo(132,689);c.lineTo(868,410);c.lineTo(868,679);c.stroke();
    text('House',308,818,110);
  });
  const leaves=[];
  for(const side of [-1,1]){
    box(portal,side*1.23,1.34,0,.105,2.68,.197,ink);
    const pivot=group(portal,side*1.174,0,0);leaves.push(pivot);
    pivot.name=side<0?'入口左门轴':'入口右门轴';
    const leaf=group(pivot,-side*.585,0,0);
    for(const s of [-1,1]){
      box(leaf,s*.542,1.325,0,.08,2.65,.096,ink);
      box(leaf,0,1.325+s*1.275,0,1.158,.10,.107,ink);
      box(leaf,-side*.433,1.17,s*.108,.032,.58,.036,steel);
      for(const y of [.915,1.427])box(leaf,-side*.433,y,s*.078,.032,.03,.083,steel);
    }
    box(leaf,0,1.32,0,1.023,2.46,.028,glass).castShadow=false;
    for(const child of leaf.children)child.castShadow=false;
    if(side===1)graphic(leaf,'门扇营业时间',.04,1.38,.04,.78,.26,(c,text)=>{
      text('1/1   HOUSE',500,220,77);text('9:00  –  20:00',500,684,105);
    });
    for(let i=0;i<5;i++){
      const x=side*(1.28+(i+.5)*2.145);
      box(front,x,2.29,0,2.105,4.5,.033,glass).castShadow=false;
      box(front,x+side*1.072,2.28,0,.062,4.56,.124,steel);
    }
    graphic(front,'临街玻璃字',side*2.37,1.96,.039,1.99,.69,(c,text)=>{
      text('模速',194,313,149);text('第三空间',639,564,150);
      text('One of One,   All in One.',492,886,53,'#fffcf6',500);
    });
  }
  graphic(front,'彩色窗贴',2.48,1.21,.05,1.43,.76,(c,text)=>{
    for(const [i,str] of ['有“模”','有 YOUNG','SMC'].entries()){
      c.fillStyle=['#f79859','#d2b3ee','#d0e570'][i];c.fillRect([200,26,170][i],i*300+50,[742,944,550][i],276);
      text(str,i===2?445:507,i*300+182,135,'#202029',900);
    }
  });
  for(const [i,t] of ['造物','碰撞','灵感','发现'].entries())
    graphic(front,t,-4.26-i*1.04,1.96-(i%2)*.48,.045,.88,.42,(c,text)=>text(t,500,500,301));
  // Reflect light along the upper glass without obstructing the entrance.
  for(const side of [-1,1]){
    graphic(front,'窗面反光',side*5.55,2.22,.026,8.47,4.42,c=>{
      const g=c.createLinearGradient(0,0,170,680);
      g.addColorStop(0,'rgba(195,224,255,.26)');g.addColorStop(.65,'rgba(233,242,255,.015)');
      c.fillStyle=g;c.fillRect(0,0,1000,1000);
      c.fillStyle='rgba(240,248,255,.075)';
      for(const x of [110,168,670]){
        c.beginPath();c.moveTo(x,0);c.lineTo(x+51,0);c.lineTo(x-142,1000);c.lineTo(x-193,1000);c.fill();
      }
    });
  }
  const surroundings=new T.Group();surroundings.name='漫游环境';
  surroundings.add(makeStreet());
  const ceiling=solid(0xf6f3ec);
  box(surroundings,0,4.57,0,24.4,.14,20.12,ceiling).castShadow=false;
  for(const s of [-1,1]){
    box(surroundings,s*12,s>0?3.795:3.255,0,.14,s>0?1.41:2.49,20,ceiling).castShadow=false;
    box(surroundings,0,3.78,-10,24,1.44,.1,ceiling).castShadow=false;
  }
  const lights=new T.InstancedMesh(new T.CylinderGeometry(.072,.072,.016,16),new T.MeshBasicMaterial({color:0xfffef3}),120);
  for(let i=0;i<120;i++)lights.setMatrixAt(i,new T.Matrix4().makeTranslation(i%12*2-11,4.488,Math.floor(i/12)*2-9));
  surroundings.add(lights);surroundings.visible=false;
  return {surroundings,leaves,open(t){
    leaves[0].rotation.y=t*1.52;leaves[1].rotation.y=-t*1.52;
  }};
};
