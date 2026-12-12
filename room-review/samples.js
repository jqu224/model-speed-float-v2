// Each P68 to P73 group uses its own tabletop origin in metres.
window.makeSample=(g,it,h)=>{
  if(!it.type.startsWith('sample-'))return false;
  const {T,box,cylinder,oval,rod,tube,group,panel,part,label,maple,surface}=h;
  const k=it.type.slice(7),iv='#f0eee5',ink='#232933',steel='#929da5',gold='#d7a154',red='#af3b32',leaf='#62855d',wood='#955b38',pi=Math.PI;
  const b=(...args)=>box(g,...args),c=(...args)=>cylinder(g,...args),o=(...args)=>oval(g,...args);
  const wheel=(x,y,z,d,l,m)=>{const obj=c(x,y,z,d,l,d,m,36);obj.rotation.x=pi/2;return obj};
  const colors=['#e68d92','#e4ad44','#6bb29b','#b43139','#86b2d4',iv];
  function plaque(x,z,title){
    const p=group(g,x,.071,z);p.rotation.x=-.17;
    box(p,0,0,0,.163,.133,.006,iv);
    panel(p,0,.028,.004,.147,.039,label(title,ink,iv,4));
    for(let i=0;i<4;i++)box(p,-.015,-.012-i*.009,.004,.092-i*.008,.002,.001,steel);
  }
  function map(){
    b(0,.009,0,it.w,.018,.425,'#939496');
    for(let i=0;i<5;i++)for(let j=0;j<4;j++){
      const x=(i-2)*it.w/5,z=(j-1.5)*.1;
      if(k==='river'&&i===Math.round(1.7+Math.sin(j*1.8)))continue;
      b(x,.02,z,it.w/5-.012,.005,.09,'#d6d3cb');
      if(j===3&&k==='blocks')continue;
      const y=.024+.012*((i*7+j*3)%5);
      b(x-.019,.022+y/2,z,.04,y,.069,iv);b(x+.025,.037,z+.01,.031,.031,.049,iv);
    }
  }
  switch(k){
    case 'bambu':{
      b(0,.035,0,.43,.07,.417,'#dadbd5');b(0,.077,-.02,.31,.026,.31,ink);
      b(0,.092,-.02,.312,.007,.314,'#aa8e65');
      for(const s of [-1,1]){
        b(.19*s,.32,-.046,.035,.56,.05,steel);b(.19*s,.325,-.017,.013,.54,.007,iv);
        b(.19*s,.246,-.035,.069,.082,.08,iv);b(.19*s,.246,.01,.05,.048,.016,ink);
        rod(g,[-.223,.25+s*.015,.037],[.223,.25+s*.015,.037],.006,steel);
      }
      b(0,.595,-.044,.423,.037,.047,iv);b(-.046,.254,.063,.079,.106,.074,iv);
      wheel(-.046,.24,.104,.052,.012,ink);wheel(-.046,.24,.112,.024,.006,steel);
      c(-.046,.191,.063,.018,.024,.018,gold);
      b(-.14,.71,-.044,.032,.208,.046,iv);b(-.062,.799,-.044,.18,.03,.039,iv);
      tube(g,[[-.046,.309,.06],[-.065,.49,.028],[.08,.72,.015],[.067,.79,-.03],[.01,.80,-.04]],.0055,iv);
      tube(g,[[-.06,.30,.056],[.11,.20,.063],[.236,.252,.015],[.22,.071,-.11]],.004,ink);
      b(.171,.096,.187,.125,.081,.015,ink).rotation.x=-.67;
      b(.171,.103,.195,.105,.061,.004,'#365269').rotation.x=-.67;
      b(.164,.035,.211,.027,.015,.005,leaf);plaque(-.21,.166,'Bambu Lab');break;
    }
    case 'blocks':
      map();
      for(let i=0;i<3;i++){
        const x=(i-1)*.17;b(x,.062,.157,.161,.084,.092,'#d9c6a4');b(x,.11,.157,.172,.014,.108,'#74665b');
        for(let j=-2;j<=2;j++)b(x+j*.029,.065,.204,.02,.054,.004,j?red:ink);
      }
      for(let i=0;i<4;i++)o(.259,.078,.18-i*.032,.048,.064,.044,leaf);
      break;
    case 'river':
      map();tube(g,[[-.03,.021,-.20],[.09,.021,-.11],[-.05,.021,.04],[-.14,.021,.18]],.044,'#81aabb');
      for(let j=0;j<3;j++){
        const y=[.36,.21,.145][j],x=.137-j*.08;
        b(x,y/2+.055,.101,.06,y,.058,'#416078');
        for(let i=-2;i<=2;i++)b(x+i*.011,y/2+.055,.131,.002,y,.003,'#8faebe');
      }break;
    case 'temple':
      b(0,.018,0,.402,.036,.324,'#68645f');b(0,.042,0,.34,.022,.274,'#b7a188');
      for(let i=-2;i<=2;i++)for(const s of [-1,1])c(i*.072,.111,s*.109,.018,.13,.018,red);
      b(0,.11,0,.264,.123,.173,'#762e25');
      for(let i=-3;i<=3;i++)b(i*.034,.11,.088,.019,.084,.008,gold);
      for(let j=0;j<3;j++)b(0,.012+j*.012,.19-j*.014,.136,.024,.027,steel);
      for(const s of [-1,1])for(let j=0;j<15;j++){
        const t=j/14,w=.27+.175*t;
        b(0,.266-.101*t+s*.0001,s*.151*t,w,.019,.016,'#657146');
        for(const end of [-1,1])b(end*w*.485,.274-.101*t+.033*t*t,s*.151*t,.02,.023,.018,'#959158');
      }
      b(0,.284,0,.305,.022,.018,gold);break;
    case 'castle':
      c(0,.034,0,.28,.068,.28,wood);o(0,.127,0,.34,.159,.31,'#87553d');
      for(let i=0;i<8;i++){
        const a=i*pi/4,x=Math.sin(a)*.105,z=Math.cos(a)*.103,y=.18+(i%3)*.036;
        c(x,y,z,.078,.116,.078,i%2?wood:'#c79260');
        part(g,new T.ConeGeometry(.053,.082,8),i%2?'#91452c':'#48545b',x,y+.094,z);
        wheel(x,y,z+.04,.031,.008,gold);wheel(x,y,z+.045,.019,.005,ink);
      }
      for(const x of [-.058,.054]){
        c(x,.28,-.017,.036,.25,.036,'#5c4438');c(x,.402,-.017,.05,.021,.05,gold);
        for(let i=0;i<4;i++)o(x+.014*i,.433+i*.017,-.017,.06,.05,.058,iv);
      }
      wheel(0,.141,.159,.12,.022,gold);wheel(0,.141,.172,.087,.012,wood);
      for(let i=0;i<8;i++)b(0,.141,.182,.098,.008,.008,gold).rotation.z=i*pi/8;
      break;
    case 'studio':
      b(0,.013,0,.39,.025,.26,steel);b(0,.028,0,.336,.005,.146,ink);
      b(0,.142,.141,.39,.26,.019,steel).rotation.x=.178;plaque(.25,.13,'Creator Hub');o(-.245,.019,0,.064,.038,.102,ink);break;
    case 'turbine':{
      b(0,.018,0,.548,.036,.245,iv);
      for(const x of [-.204,.204])b(x,.107,0,.031,.17,.069,iv);
      rod(g,[-.295,.212,0],[.292,.212,0],.038,steel);
      for(let j=0;j<9;j++){
        const x=-.23+j*.055,r=[.16,.135,.115,.104,.091,.082,.085,.088,.101][j];
        const rotor=group(g,x,.212,0);rotor.name='叶轮 '+(j+1);rotor.rotation.z=pi/2;
        cylinder(rotor,0,0,0,.089,.042,.089,iv);
        for(let i=0;i<16;i++){
          const a=i*pi/8+j*.14,arm=group(rotor);arm.rotation.y=a;
          box(arm,0,0,r*.57,.015,.027,r*.83,j===0||j===8?iv:'#3d5066').rotation.z=.48;
        }
        const rim=part(rotor,new T.TorusGeometry(r,.009,8,36),iv,0,0,0);rim.rotation.x=pi/2;
      }
      for(const y of [.155,.19,.225])rod(g,[-.218,y,.106],[.24,y,.091],.016,iv);
      part(g,new T.ConeGeometry(.062,.105,28),iv,.259,.212,0).rotation.z=-pi/2;
      plaque(-.12,.171,'Engine');break;
    }
    case 'radio':{
      b(0,.115,0,.379,.23,.193,'#a36a46');
      const weave=surface('woven-speaker',384,198,ctx=>{
        ctx.fillStyle='#736455';for(let i=0;i<96;i++)for(let j=0;j<49;j++)ctx.fillRect(i*4+j%2,j*4,2,3);
        ctx.font='italic bold 51px Georgia';ctx.textAlign='center';ctx.fillStyle='#352a20';ctx.fillText('Marshall',192,119);
      },'#e0d3b6');
      panel(g,0,.115,.098,.352,.197,weave);b(0,.231,0,.31,.006,.079,gold);
      for(let i=-2;i<=2;i++)c(i*.053,.243,0,.029,.023,.029,i===2?iv:ink);
      break;
    }
    case 'tank':{
      const water=new T.MeshStandardMaterial({color:0x66cdef,transparent:true,opacity:.19,depthWrite:false,roughness:.13});
      b(0,.029,0,.684,.058,.372,ink);b(0,.242,0,.675,.37,.361,water).castShadow=false;
      b(0,.239,-.18,.67,.368,.009,'#254461');b(.27,.204,0,.114,.307,.351,'#152433');
      b(0,.445,0,.692,.05,.382,ink);b(0,.479,0,.674,.022,.371,steel);
      b(0,.416,0,.639,.008,.34,new T.MeshBasicMaterial({color:0x93eaff}));
      for(const x of [-.336,.336])b(x,.237,.18,.006,.37,.006,'#b5e1ed');
      for(let j=0;j<34;j++)o(.181+.024*Math.sin(j*17),.075+j*.009,.072+.039*Math.cos(j),.009,.011,.009,'#b9f0fa');
      for(let i=0;i<3;i++){
        const x=i*.14-.216,y=.157+.113*(i%2),z=.074-i*.063,color=i?red:iv;
        o(x,y,z,.098,.044,.034,color);part(g,new T.ConeGeometry(.032,.05,4),color,x-.056,y,z).rotation.z=-pi/2;
        o(x+.029,y+.006,z+.013,.008,.008,.008,ink);
      }
      plaque(-.112,0,'Smart Tank');g.children.at(-1).position.y+=.49;break;
    }
    case 'wing':case 'round':{
      const shape=new T.Shape(it.outline.map(([x,z])=>new T.Vector2(x,-z)));
      const slab=new T.ExtrudeGeometry(shape,{depth:.049,bevelEnabled:false});
      slab.rotateX(-pi/2);
      part(g,slab,maple,0,.731,0).name='连续弧形桌面';
      function foot(x,z){
        c(x,.3655,z,.138,.731,.138,steel);
        c(x,.018,z,.495,.036,.495,ink,40);
      }
      if(k==='wing'){
        foot(-.7,.02);foot(.65,.029);
        for(const [x,z,a] of [[-.73,.80,-.23],[.6,.765,.24],[.03,-.808,pi]]){
          const seat=group(g,x,0,z);seat.rotation.y=a;h.woodChair(seat,0,0);
        }
        for(const [x,z,angle] of [[-.61,.17,-.12],[.51,.13,.17],[-.07,-.26,pi]]){
          const laptop=group(g,x,.78,z);laptop.rotation.y=angle;
          box(laptop,0,.008,0,.335,.016,.232,steel);
          box(laptop,0,.018,-.018,.305,.005,.128,ink);
          const screen=group(laptop,0,.014,-.109);screen.rotation.x=-.22;
          box(screen,0,.11,0,.338,.219,.014,ink);
          box(screen,0,.11,.009,.321,.20,.004,'#435969');
        }
        c(-.27,.895,.251,.068,.23,.068,iv);
        c(-.27,1.023,.251,.043,.027,.043,steel);
        for(let j=0;j<4;j++)b(.112,.787+j*.012,.225,.205,.011,.156,colors[j]).rotation.y=.05*j;
        break;
      }
      foot(-.032,.06);foot(-.45,-.866);
      // Stagger the small transparent stands and samples beside the column.
      for(const x of [-.68,-.15])b(x,.96,-.83,.012,.36,.013,steel);
      b(-.415,1.137,-.83,.562,.014,.134,steel);
      for(let i=0;i<6;i++){
        const x=-.637+.089*i;
        c(x,1.165,-.831,.054,.044,.054,colors[i]);
        o(x,1.209,-.831,.058,.059,.058,iv);
      }
      for(const [x,z,n] of [[-.63,-.67,6],[-.64,-.57,3],[-.39,.146,4],[-.312,.233,3],[.14,.236,5],[-.313,.371,6],[.419,.313,3],[-.685,-.186,3]]){
        for(let j=0;j<n;j++){
          const xx=x+j*.066,y=.025+.009*(j%3);
          c(xx,.78+y/2,z,.052,y,.052,colors[(j+n)%6],12);
          o(xx,.789+y,z,.042,.026,.042,colors[(j+2)%6]);
        }
      }
      for(let i=0;i<3;i++){
        const x=-.43+i*.11;
        b(x,.797,-1.014,.084,.034,.088,ink);
        c(x,.868,-1.014,.059,.108,.059,red);
        o(x,.949,-1.014,.086,.081,.086,colors[i+2]);
      }
      break;
    }
    case 'rose':case 'indigo':{
      const dark=k==='rose'?wood:ink,base=k==='rose'?'#dba14d':'#ede1bf',detail=k==='rose'?'#9e3040':'#234062';
      const face=surface(k,512,512,ctx=>{
        ctx.translate(256,256);ctx.fillStyle=detail;ctx.strokeStyle=detail;
        for(const radius of [31,82,137,189,237]){
          ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,radius,0,2*pi);ctx.stroke();
          const count=Math.round(radius/28)*6;
          for(let i=0;i<count;i++){
            ctx.rotate(2*pi/count);ctx.beginPath();ctx.ellipse(radius-20,0,19,8,.35,0,2*pi);ctx.fill();
          }
        }
        for(let i=0;i<12;i++){
          ctx.rotate(pi/6);ctx.beginPath();ctx.arc(159,0,17,0,2*pi);ctx.fill();
          ctx.beginPath();ctx.arc(160,0,29,0,2*pi);ctx.stroke();
        }
      },base);
      c(0,.013,0,.205,.026,.127,dark);c(0,.154,0,.017,.278,.017,base);
      for(const s of [-1,1])tube(g,[[s*.079,.015,0],[s*.025,.087,0],[s*.077,.195,0],[s*.07,.238,0]],.009,dark);
      wheel(0,.311,0,.261,.012,detail);
      for(const s of [-1,1])part(g,new T.CircleGeometry(.127,64),face,0,.311,s*.0065).rotation.y=s<0?pi:0;
      break;
    }
    case 'vases':
      for(const [x,color] of [[-.208,'#ecd3a7'],[-.078,iv]]){
        const form=new T.LatheGeometry([[.003,0],[.037,0],[.058,.056],[.049,.107],[.022,.168],[.026,.206],[.04,.227],[.034,.228],[.016,.201]].map(p=>new T.Vector2(...p)),80);
        const v=form.attributes.position;
        for(let i=0;i<v.count;i++){
          const r=1+.085*Math.cos(14*Math.atan2(v.getX(i),v.getZ(i))+v.getY(i)*91);
          v.setXYZ(i,v.getX(i)*r,v.getY(i),v.getZ(i)*r);
        }
        form.computeVertexNormals();part(g,form,color,x,0,.025);
      }
      for(let i=0;i<4;i++){
        const ring=part(g,new T.TorusGeometry(.094,.024,12,40),'#83badc',.119,.027+i*.041,-.027);
        ring.rotation.x=pi/2;
      }
      c(.119,.012,-.027,.201,.019,.201,'#6395c5');break;
    case 'mech':
      b(0,.014,0,.209,.028,.161,ink);b(0,.225,0,.09,.102,.063,'#273957');b(0,.20,.031,.046,.042,.019,red);
      b(0,.303,0,.056,.058,.057,iv);b(0,.305,.03,.053,.012,.01,ink);
      for(const s of [-1,1]){
        rod(g,[0,.298,.035],[s*.062,.367,.035],.004,gold);
        rod(g,[s*.026,.193,0],[s*.056,.091,.017],.023,steel);
        rod(g,[s*.056,.12,.017],[s*.075,.048,0],.029,iv);
        b(s*.076,.04,.019,.052,.029,.081,red);
        b(s*.068,.26,0,.062,.054,.072,iv).rotation.z=-s*.3;
        rod(g,[s*.073,.245,0],[s*.107,.151,.054],.019,iv);
        b(s*.105,.148,.056,.034,.039,.045,ink);
      }break;
    case 'jet':{
      const {stand,hull}=JetAsset.createRedJet(T);
      for(const piece of [stand,hull])window.batchFixture(piece,h);
      const base=group(g);
      base.scale.setScalar(.142);
      base.rotation.y=Math.PI;
      base.add(stand,hull);
      box(base,0,.205,0,1.47,.41,1.02,'#ebe8da');
      stand.position.y=.41;
      hull.position.y=1.095;
      hull.rotation.set(.53,0,-.18);
      return true;
    }
    case 'toys':
      for(let i=0;i<8;i++){
        const x=(i%4-1.5)*.119,z=i<4?-.08:.059,y=i<4?.165:.096,color=colors[(i+2)%6];
        o(x,y*.43,z,.076,y,.076,color);o(x,y,z,.092,.084,.087,color);
        for(const s of [-1,1]){
          o(x+s*.033,y+.035,z,.035,.039,.03,color);
          o(x+s*.018,y+.003,z+.04,.009,.011,.008,ink);
        }
        o(x,y-.015,z+.04,.028,.019,.019,iv);
      }break;
    case 'fruit':
      for(let i=0;i<3;i++)tube(g,[[-.128,.024,.044*i],[-.052,.021,.044*i],[.021,.046,.044*i],[.061,.09,.044*i]],.018,'#eed258');
      for(let i=0;i<5;i++){const x=.102-i*.045;c(x,.042,-.059,.038,.084,.038,'#78adbd');c(x,.086,-.059,.04,.006,.04,steel);}break;
    case 'pots':case 'cakes':case 'sweets':case 'minis':{
      const nx=k==='cakes'||k==='sweets'?2:3,nz=k==='minis'?5:k==='cakes'?2:3;
      const pitch=k==='cakes'?.091:.061;
      if(k!=='minis')b(0,.007,0,nx*pitch+.012,.014,nz*pitch+.01,k==='cakes'?wood:iv);
      if(k==='cakes')tube(g,[[0,.01,-.09],[0,.165,-.074],[0,.187,0],[0,.165,.074],[0,.01,.09]],.008,wood);
      for(let i=0;i<nx*nz;i++){
        const x=(i%nx-(nx-1)*.5)*pitch,z=(Math.floor(i/nx)-(nz-1)*.5)*pitch;
        const color=k==='sweets'?colors[0]:colors[(i*5)%6];
        c(x,.032,z,pitch*.71,.038,pitch*.71,k==='pots'?wood:iv);
        for(let j=0;j<6;j++){
          const a=j*pi/3;
          o(x+.013*Math.sin(a),.058,z+.013*Math.cos(a),pitch*.22,.022+i%3*.006,pitch*.36,k==='pots'&&i%2?leaf:color).rotation.y=a;
        }
        o(x,.064,z,.019,.024,.019,gold);
      }break;
    }
    case 'shell':
      for(let j=-6;j<=6;j++)o(j*.014,.035+.007*Math.cos(j),0,.02,.058,.14-j*j*.002,j%2?steel:ink).rotation.y=.055*j;
      break;
    case 'proofs':
      // Use a white sample for the unidentified contents of the P05 parcel.
      b(0,.109,0,.586,.218,.399,'#b08459');
      b(0,.219,0,.59,.009,.407,'#d3aa7f');
      for(let i=0;i<3;i++){
        const x=(i-1)*.18;
        c(x,.231,.008,.154,.015,.154,iv);
        for(let j=0;j<12;j++){
          const a=j*pi/6;
          const y=.05+.013*(i===0?j:5+Math.cos(a*(i+1))*3);
          b(x+.05*Math.sin(a),.237+y/2,.05*Math.cos(a),.028,y,.009,iv).rotation.y=a;
        }
      }
      break;
    case 'spools':
      for(const [x,z,y] of [[-.21,0,.34],[.225,-.16,.28]]){
        b(x,.012,z,.417,.023,.39,wood);
        for(const s of [-1,1]){
          b(x,y/2,z+s*.19,.419,y,.012,'#b88857');b(x+s*.203,y/2,z,.012,y,.38,'#c69762');
          b(x,y-.017,z+s*.258,.406,.012,.142,'#d3a979').rotation.x=s*.26;
        }
        for(let j=0;j<4;j++){
          const h=.071+j*.102;c(x,h,z,.244,.084,.244,j%2?iv:ink);
          for(const t of [-1,1])c(x,h+t*.046,z,.308,.009,.308,iv);
          c(x,h+.051,z,.089,.004,.089,ink);
        }
      }break;
    default:throw Error(k);
  }
  // Merge repeated static meshes per item to preserve selection and export.
  return window.batchFixture(g,h);
};
// Merge only identical materials within each item. Preserve transparent covers and printed textures.
window.batchFixture=(g,{T,part})=>{
  const batches=new Map();
  g.updateMatrixWorld(true);
  g.traverse(mesh=>{
    if(!mesh.isMesh||mesh.name||mesh.material.transparent||mesh.material.map)return;
    if(!batches.has(mesh.material))batches.set(mesh.material,[]);
    batches.get(mesh.material).push(mesh);
  });
  for(const [material,meshes] of batches){
    if(meshes.length<6)continue;
    const pos=[],normals=[],uv=[],indices=[];
    for(const mesh of meshes){
      const base=pos.length/3;
      const geo=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
      pos.push(...geo.attributes.position.array);
      normals.push(...geo.attributes.normal.array);
      uv.push(...geo.attributes.uv.array);
      for(let i=0;i<(geo.index?.count??geo.attributes.position.count);i++)indices.push(base+(geo.index?geo.index.getX(i):i));
      mesh.removeFromParent();
    }
    const geo=new T.BufferGeometry();
    for(const [name,data,size] of [['position',pos,3],['normal',normals,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
    geo.setIndex(indices);part(g,geo,material,0,0,0);
  }
  return true;
};
