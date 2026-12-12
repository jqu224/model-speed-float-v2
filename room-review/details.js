// Photo-based fixtures in local coordinates. Vertical signs use two printed faces.
window.buildDetails=(g,it,h)=>{
  const {T,box,group,rod,oval,cylinder,panel,label,plant,maple,plate,woodChair,surface}=h;
  const wood='#d6b587', steel='#514c48',ivory='#eeeae0',dark='#49413d';
  const glow=new T.MeshBasicMaterial({color:0xffe5b8,side:T.DoubleSide});
  function sign(parent,x,y,z,w,d,text,ink,bg){
    const paint=label(text,ink,bg,w/d);
    for(const s of [-1,1])panel(parent,x,y,z+s*.024,w,d,paint,s===1?0:Math.PI);
  }
  function edge(a,b){
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    const frame=group(g,(a[0]+b[0])/2,0,(a[1]+b[1])/2);
    frame.rotation.y=-Math.atan2(dz,dx);return [frame,length];
  }
  function mint(parent,x,z){
    const chair=group(parent,x,0,z);box(chair,0,.45,0,.43,.05,.43,'#91b9ae');box(chair,0,.67,.19,.43,.38,.04,'#91b9ae');
    for(const s of [-1,1])for(const t of [-1,1])rod(chair,[s*.2,0,t*.21],[s*.16,.44,t*.16],.013,ivory);
  }
  function holes(parent,x,y,z,w,height){
    const mat=surface('drilled-birch',512,256,c=>{
      c.fillStyle='#8a6748';for(let i=6;i<512;i+=12)for(let j=6;j<256;j+=12){c.beginPath();c.arc(i,j,1.7,0,Math.PI*2);c.fill();}
    },'#d6b994');
    panel(parent,x,y,z,w,height,mat);
  }
  if(window.makePicSix(g,it,h)||window.makePicFive(g,it,h)||window.makeWorkshop(g,it,h)||window.makeSample(g,it,h)||window.makeCornerFixture(g,it,h)||window.makePhotoFixture(g,it,h))return;
  switch(it.type){
    case 'kiosk':{
      const [a,b,c]=it.outline;
      const shape=new T.Shape(it.outline.map(([x,z])=>new T.Vector2(x,-z)));
      const roof=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.07,bevelEnabled:false}),glow);
      roof.rotation.x=-Math.PI/2;roof.position.y=2.3;roof.name='三角发光顶';g.add(roof);
      for(const [x,z] of it.outline)box(g,x,1.3,z,.17,2.6,.17,dark);
      for(const [i,start,end] of [[0,a,c],[1,c,b],[2,b,a]]){
        const [wall,w]=edge(start,end);box(wall,0,2.42,0,w,.43,.16,dark);
        if(i===2)continue;
        sign(wall,0,2.42,.074,w*.83,.34,i?'AI 造物   →':'AI Creator Hub',i?'#402c2a':'#fff1cc',i?'#efc9b8':dark);
        // At the open ends, trim the worktops to the diagonal. Mitre the shared corner.
        const half=w/2;
        const front=half-.065;
        const back=half-.54;
        const profile=new T.Shape();
        profile.moveTo(-front,.065);
        profile.lineTo(front,.065);
        profile.lineTo(back,.54);
        profile.lineTo(-back,.54);
        profile.closePath();
        const top=new T.Mesh(new T.ExtrudeGeometry(profile,{depth:.055,bevelEnabled:false}),maple);
        top.rotation.x=-Math.PI/2;
        top.position.y=.97;
        wall.add(top);
        const moduleWidth=(w-1.04)/4;
        for(let j=0;j<4;j++)box(wall,(j-1.5)*moduleWidth,.49,-.275,moduleWidth-.012,.96,.46,'#514c48');
        box(wall,-1.61,1.53,.03,.53,1.42,.11,dark);
        for(let j=0;j<5;j++){box(wall,-1.78,1.12+j*.21,.09,.07,.07,.02,'#de9687');box(wall,-1.56,1.12+j*.21,.09,.28,.025,.02,ivory);}
      }
      const stool=group(g,0,0,-.65);stool.scale.set(1.1,1.5,1);woodChair(stool,0,0);break;
    }
    case 'screens':{
      for(const [i,n] of [1,2,2].entries()){
        const [f,w]=edge(it.outline[i],it.outline[i+1]);
        box(f,0,1.1,0,w,2.2,.08,'#454956');box(f,0,.75,.31,w,.065,.57,'#4a4d51');
        for(const s of [-1,1])box(f,s*(w/2-.045),.37,.28,.055,.74,.5,steel);
        for(let j=0;j<n;j++)panel(f,(j-(n-1)/2)*.72,1.44,.049,.55,.88,plate(['screenA','screenB','screenC'][(i+j)%3]));
        box(f,0,.935,.31,.37,.27,.04,'#21262c');box(f,0,.94,.335,.33,.21,.01,'#8aa5a9');box(f,0,.8,.47,.36,.022,.16,'#282b2c');woodChair(f,0,.93);
        if(i===0)panel(f,0,2,.055,.86,.19,label('AI 灵感','#89ffd4','#344441',4));
      }break;
    }
    case 'coffee-bar':{
      box(g,0,1.27,-1,4.87,2.54,.15,'#877369');box(g,0,2.74,-.02,5.18,.22,2.57,maple);
      const wordmark=label('one shot','#ffffff','#736254',5);
      wordmark.emissive.set(0xffffff);wordmark.emissiveMap=wordmark.map;wordmark.emissiveIntensity=.65;
      panel(g,1.38,2.905,1.29,1.6,.32,wordmark);
      for(let i=0;i<12;i++)cylinder(g,(i%6-2.5)*.78,2.625,i<6?.8:-.7,.074,.02,.074,glow);
      for(const x of [-1.97,-1.05])rod(g,[x,2.64,.4],[x,2.22,.4],.01,steel);
      box(g,-1.51,1.99,.4,1.2,.59,.055,'#272d30');panel(g,-1.51,2,.432,1.15,.54,window.barMenu);
      for(const x of [-.65,.66,1.88]){rod(g,[x,2.64,.65],[x,2.19,.65],.009,steel);cylinder(g,x,2.17,.65,.11,.08,.11,glow);}
      box(g,0,.54,.74,4.8,1.08,.72,'#a48777');box(g,0,1.1,.74,4.9,.065,.79,'#e5d7be');
      box(g,0,1.024,1.112,4.76,.045,.026,glow);
      for(let i=0;i<50;i++)box(g,-2.36+i*.096,.49,1.106,.012,.96,.015,'#907968');
      box(g,-.73,1.36,.64,.81,.45,.42,'#8e9292');box(g,-.73,1.35,.87,.72,.22,.05,'#373734');
      for(let i=0;i<9;i++){const x=-2.1+i*.49;box(g,x,1.235,1,.22,.19,.03,i%2?'#a96a49':'#efe2cd');cylinder(g,x,1.24,.83,.095,.22,.095,ivory);}
      plant(g,1.89,1.13,.65,.64);break;
    }
    case 'round':{
      const y=1.04;
      cylinder(g,0,y/2,0,.55,y,.56,ivory,48);cylinder(g,0,y,0,it.w,.065,it.d,maple,64);
      for(let i=0;i<6;i++)box(g,-.54+i*.17,y+.065,.37,.13,.06,.14,i%2?ivory:wood);
      box(g,-.5,y+.22,-.1,.3,.42,.035,steel);cylinder(g,.28,y+.16,0,.08,.29,.08,'#cc9478');
      const seat=group(g,1.06,0,0);seat.scale.y=1.53;seat.rotation.y=1.57;woodChair(seat,0,0);
      break;
    }
    case 'mint-seat':mint(g,0,0);break;
    case 'pot':plant(g,0,0,0,1.68);break;
    case 'chairs':for(const x of [-.48,.48])mint(g,x,0);break;
    case 'terrace':{
      const footprint=new T.Shape(it.outline.map(([x,z])=>new T.Vector2(x,-z)));
      const deck=new T.ExtrudeGeometry(footprint,{depth:.16,bevelEnabled:false});
      deck.rotateX(-Math.PI/2);
      const uv=deck.getAttribute('uv');
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/it.w+.5,uv.getY(i)/it.d+.5);
      const platform=new T.Mesh(deck,maple);
      platform.castShadow=true;platform.receiveShadow=true;g.add(platform);
      break;
    }
    case 'fold':box(g,0,.76,0,1.45,.05,.68,ivory);for(const x of [-.6,.6])for(const z of [-.26,.26])rod(g,[x,0,z],[x,.76,-z],.023,steel);
      for(let i=0;i<6;i++)box(g,.08*i-.22,.8+i*.016,0,.52,.013,.35,'#f3eee3').rotation.y=i*.17;break;
    case 'peg':for(const x of [-1.35,1.35]){box(g,x,1.38,0,2.36,1.46,.075,wood);holes(g,x,1.38,.04,2.34,1.44);
      for(let i=0;i<4;i++)box(g,x-.78+i*.5,1.4+(i%2)*.24,.06,.36,.46,.026,i%2?ivory:'#a3ada5');}break;
    default:{
      if(it.type.startsWith('soft')){const col=['#87938a','#d2ae50','#ab9483','#a0aba8','#d4b57a','#837a78'][+it.type.at(-1)-1];
        oval(g,0,.24,0,.82,.5,.73,col);oval(g,0,.42,-.21,.69,.43,.4,col);break;}
      const canvas=it.type.startsWith('canvas'),height=canvas?1.08:.37;
      const [bg,text]=({green:['#c5cf5c','One of one.     ─────────     All in one.'],blue:['#709cd4','1    ──────    1 ÷ 1    碰撞    ──────    1'],orange:['#eb795c','微醺由自己定义'],purple:['#b6a2d5','模速第三空间']})[it.type]||[['#c9d9a5','#acbfdf','#ecc0cd','#e39d91'][+it.type.at(-1)],''];
      const mat=canvas?window.bannerArt[+it.type.at(-1)]:label(text,'#343e40',bg,it.w/height);
      for(const s of [-1,1]){
        panel(g,0,height/2,s*.008,it.w,height,mat,s===1?0:Math.PI);
        rod(g,[s*it.w*.39,height,0],[s*it.w*.39,height+.34,0],.007,steel);
      }
    }
  }
};
