// P74 front, P75 rear and P21 horizontal unit. Each origin sits on the support surface.
window.makeWorkshop=(g,it,h)=>{
  if(!it.type.startsWith('workshop-'))return false;
  const {T,group,box,cylinder,rod,part,panel,label,maple,tube}=h;
  const dark='#25292f',black='#131b21',gray='#565a60',ivory='#ebe9df',steel='#9ba6a7';
  const tint=new T.MeshStandardMaterial({color:0x364454,roughness:.19,transparent:true,opacity:.46,depthWrite:false,side:T.DoubleSide});
  const b=(...args)=>box(g,...args);
  function badge(p,x,y,z,w,text,background=dark,ink=ivory){
    panel(p,x,y,z,w,w/4,label(text,ink,background,4));
  }
  function lid(parent,x,y,z,w,colors){
    const a=group(parent,x,y,z);a.name='四盘供料舱';
    box(a,0,.036,0,w,.072,.32,dark);
    for(const s of [-1,1])box(a,0,.09,s*.145,w,.065,.02,black);
    for(let i=0;i<4;i++){
      const spool=group(a,(i-1.5)*w*.225,.157,0);spool.name='料盘 '+(i+1);
      spool.rotation.z=Math.PI/2;
      cylinder(spool,0,0,0,.184,.078,.184,colors[i],32);
      for(const s of [-1,1]){
        cylinder(spool,0,s*.043,0,.215,.008,.215,'#737a82',32);
        cylinder(spool,0,s*.048,0,.055,.004,.055,dark);
      }
    }
    const shape=new T.Shape();
    shape.moveTo(-.159,0);shape.lineTo(-.159,.052);
    shape.bezierCurveTo(-.159,.225,.159,.225,.159,.052);
    shape.lineTo(.159,0);shape.closePath();
    const geom=new T.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false,curveSegments:28});
    geom.translate(0,0,-w/2);geom.rotateY(Math.PI/2);
    part(a,geom,tint,0,.115,0).castShadow=false;
    box(a,0,.048,.163,.11,.025,.01,black);
    for(let i=0;i<4;i++)box(a,(i-1.5)*.02,.05,.169,.009,.004,.002,'#81eada');
  }
  function platform(x,y,w,d,name){
    const r=d*.5,s=new T.Shape(),l=w/2-r;
    s.moveTo(-l,-r);s.lineTo(l,-r);s.absarc(l,0,r,-Math.PI/2,Math.PI/2,false);
    s.lineTo(-l,r);s.absarc(-l,0,r,Math.PI/2,1.5*Math.PI,false);
    const geo=new T.ExtrudeGeometry(s,{depth:.048,bevelEnabled:false,curveSegments:24});
    geo.rotateX(-Math.PI/2);
    part(g,geo,maple,x,y-.048,0).name=name;
  }
  function screen(y,z,x){
    const bezel=group(g,x,y,z);
    bezel.rotation.x=-.34;
    box(bezel,0,0,0,.153,.082,.019,black);
    box(bezel,0,0,.011,.134,.065,.005,'#254050');
    box(bezel,-.021,.011,.015,.077,.007,.002,'#77b5b4');
    box(bezel,-.029,-.009,.015,.059,.004,.002,'#d4d6d9');
  }
  switch(it.type){
    case 'workshop-table':
      platform(-.754,.77,2.872,.94,'拓竹低台');
      platform(.974,1.06,2.432,.92,'设备高台');
      cylinder(g,-1.734,.361,0,.569,.722,.569,'#c28b70',52);
      cylinder(g,1.69,.506,0,.675,1.012,.675,ivory,52);
      cylinder(g,.23,.361,0,.45,.722,.45,ivory,48);
      for(const z of [-.28,.28])rod(g,[.24,.77,z],[.24,1.012,z],.022,steel);
      for(let i=0;i<3;i++){
        cylinder(g,-1.934,.817+i*.078,.048,.123,.062,.123,i===1?black:ivory);
        for(const dy of [-.033,.033])cylinder(g,-1.934,.817+i*.078+dy,.048,.168,.006,.168,gray);
      }
      // P74 label, pink cup and green print on the raised shelf.
      for(const [x,y,z,text] of [[-1.946,.77,.231,'H2C'],[-.92,.77,.342,'3D'],[.49,1.06,.223,'AMS 2 Pro']]){
        const card=group(g,x,y+.081,z);card.rotation.x=-.18;
        box(card,0,0,0,.115,.159,.007,ivory);
        badge(card,0,.048,.004,.101,text,ivory,dark);
        for(let i=0;i<5;i++)box(card,-.006,-.002-i*.011,.004,.083-.007*i,.003,.001,steel);
      }
      cylinder(g,-1.036,.786,.222,.174,.032,.174,ivory);
      cylinder(g,-1.036,.828,.222,.098,.056,.098,'#e7a69f');
      cylinder(g,-1.036,.857,.222,.081,.003,.081,'#b57073');
      part(g,new T.TorusGeometry(.024,.005,8,20),'#ebada7',-.979,.831,.222);
      for(const x of [.72,.94]){
        const ring=part(g,new T.TorusGeometry(.072,.015,10,30),'#a8d341',x,1.078,.331);
        ring.rotation.x=Math.PI/2;
      }
      b(.83,1.077,.331,.085,.027,.031,'#a8d341');
      for(const x of [.72,.94])b(x,1.075,.267,.021,.026,.108,'#a8d341');
      b(-.02,.779,.184,.32,.018,.227,black);
      b(-.02,.888,.049,.32,.219,.014,dark).rotation.x=-.17;
      b(-.02,.888,.058,.304,.201,.004,'#34536a').rotation.x=-.17;
      for(const x of [-1.49,-.58])tube(g,[[x,1.017,-.32],[x+.047,.82,-.51],[x,.412,-.49],[x+.14,.009,-.421],[x+.5,.007,-.4]],.005,black);
      break;
    case 'workshop-large':case 'workshop-small':{
      const large=it.type==='workshop-large',w=it.w,d=it.d,y=large?.797:.68,body=large?ivory:'#787a79';
      b(0,.029,0,w,.058,d,dark);
      b(0,y/2,-d/2+.018,w,y,.036,gray);
      for(const s of [-1,1]){
        b(s*(w/2-.018),y/2,0,.036,y,d,body);
        b(s*(w/2-.031),y/2,d/2,.062,y,.033,body);
      }
      b(0,y-.059,0,w,.118,d+.012,body);
      b(0,.051,d/2,w,.057,.031,body);
      b(0,y/2-.018,d/2,w-.119,y-.197,.012,tint).castShadow=false;
      b(0,.219,0,w-.12,.024,d-.144,steel);
      b(0,.238,0,w-.134,.012,d-.155,dark);
      for(const s of [-1,1])rod(g,[s*w*.367,.075,-.154],[s*w*.367,y-.1,-.154],.008,steel);
      rod(g,[-w*.42,y-.204,.022],[w*.42,y-.204,.022],.014,steel);
      b(.043,y-.226,.03,.107,.095,.098,black);
      b(.043,y-.281,.03,.02,.026,.02,'#c89154');
      b(w*.5-.057,y*.48,d/2+.015,.018,.13,.023,black);
      screen(y-.031,d/2+.034,-.049);
      badge(g,w*.32,y-.052,d/2+.008,.125,large?'H2C':'Bambu Lab',body,black);
      for(let i=0;i<9;i++)b(-.07,y-.15-i*.014,-d/2-.004,.248,.007,.009,dark);
      b(0,y+.052,0,w-.006,.104,d-.006,black);
      lid(g,0,y+.104,0,w-.015,large?['#4e6068','#4a78a3','#dfac53','#9fa29d']:['#c3bfb5','#97a58d','#b55347','#cebb7c']);
      break;
    }
    case 'workshop-ams':
      lid(g,0,0,0,.44,['#e2b365','#af5850','#9a92bf','#83acb2']);
      badge(g,0,.035,.17,.134,'AMS 2 Pro');
      break;
    case 'workshop-tall':{
      const w=it.w,d=it.d;
      b(0,.038,0,w,.076,d,black);
      b(0,.427,-.262,w,.77,.066,gray);
      for(const s of [-1,1]){
        b(s*.255,.429,0,.04,.769,d,gray);
        b(s*.276,.552,-.035,.004,.217,.352,black);
        for(let i=0;i<8;i++)b(s*.279,.277+i*.012,-.133,.004,.006,.182,dark);
      }
      b(0,.079,.018,.468,.018,.455,steel);
      b(0,.736,0,w,.128,d,dark);
      b(0,.41,.287,.478,.652,.013,tint).castShadow=false;
      b(0,.65,.301,.452,.026,.014,black);
      b(0,.19,.039,.37,.013,.343,gray);
      b(0,.603,0,.128,.109,.156,black);
      b(0,.532,0,.06,.041,.074,steel);
      b(.216,.415,.31,.018,.174,.02,black);
      badge(g,-.163,.738,.298,.149,'xTool');
      b(.163,.738,.30,.137,.05,.013,'#354f5b');
      cylinder(g,.196,.814,.205,.046,.029,.046,'#bd5745');
      break;
    }
    case 'workshop-wide':
      b(0,.126,0,1.26,.252,.755,ivory);
      b(0,.323,0,1.244,.142,.741,dark);
      b(0,.402,0,1.192,.016,.688,'#30414a');
      b(0,.335,.375,1.18,.086,.009,'#1b2a31');
      for(const s of [-1,1]){
        b(s*.618,.215,0,.028,.377,.749,'#c0c6c5');
        for(let i=0;i<9;i++)b(s*.633,.129+i*.015,0,.003,.006,.37,steel);
      }
      badge(g,-.449,.191,.379,.17,'xTool',ivory,dark);
      cylinder(g,-.635,.084,.285,.065,.018,.065,'#b43f34').rotation.z=Math.PI/2;
      break;
    default:return false;
  }
  return window.batchFixture(g,h);
};
