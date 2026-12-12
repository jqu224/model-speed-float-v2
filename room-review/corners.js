// Plan and solid model use the same radial profile, in metres.
window.counterRadius=(t,i)=>i===4?.57:i===3?Math.min(.57,.246/Math.abs(Math.sin(counterAngle(i,t)))):.98+.43*Math.sin(t*Math.PI)**1.65;
// Split the trim around the 8 cm bamboo panels. Both views share the segment angles.
window.counterAngle=(segment,t)=>{
  if(segment===3)return (325+22*t)*Math.PI/180;
  if(segment===4)return (361+44*t)*Math.PI/180;
  return Math.PI/4+(segment+t)*Math.PI/2;
};
window.makeCornerFixture=(g,it,h)=>{
  const {T,box,rod,oval,cylinder,part,group,panel,surface,maple}=h;
  const silver=new T.MeshStandardMaterial({color:0xb5babb,metalness:.48,roughness:.38});
  const brown='#523b30',dark='#353334',white='#f3eee3';
  function slab(parent,shape,bottom,depth,paint,bevel=.004){
    const geom=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:32});
    const uv=geom.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)*.31,.5+uv.getY(i)*.31);
    geom.rotateX(-Math.PI/2);
    return part(parent,geom,paint,0,bottom,0);
  }
  function poster(i){
    return surface('VIP poster '+i,72,130,ctx=>{
      const raw=atob(window.vipPosters[i]),image=ctx.createImageData(72,130);
      for(let j=0;j<72*130;j++){
        for(let k=0;k<3;k++)image.data[j*4+k]=raw.charCodeAt(j*3+k);
        image.data[j*4+3]=255;
      }
      ctx.putImageData(image,0,0);
    });
  }
  switch(it.type){
    case 'vip-chair':{
      // Tapered bent plywood shell, with a rolled front lip.
      const curve=[[.26,.416],[.23,.456],[.12,.463],[0,.453],[-.12,.446],[-.19,.46],[-.225,.5],[-.241,.62],[-.265,.78],[-.26,.83]];
      const shape=new T.Shape();
      shape.moveTo(...curve[0]);shape.splineThru(curve.slice(1).map(v=>new T.Vector2(...v)));
      for(const [x,y] of [...curve].reverse())shape.lineTo(x-.017,y-.017);
      shape.closePath();
      const shell=new T.ExtrudeGeometry(shape,{depth:.455,bevelSize:.009,bevelThickness:.008,bevelSegments:3});
      shell.translate(0,0,-.2275);shell.rotateY(Math.PI/2);
      const points=shell.attributes.position;
      for(let i=0;i<points.count;i++){
        const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
        points.setXYZ(i,x*(1-.19*Math.max(0,y-.5)),y+.36*x*x,z-.88*x*x*Math.max(0,(y-.46)*2.7));
      }
      shell.computeVertexNormals();part(g,shell,brown,0,0,0).name='弧形座背';
      for(const s of [-1,1]){
        const x=.253*s;
        const path=[[x,.51,.17],[x,.038,.22],[x,.013,.205],[x,.013,-.219],[x,.04,-.232],[x,.578,-.204],[x,.60,-.18],[x,.60,.141],[x,.57,.164],[s*.217,.565,.195]];
        for(let j=1;j<path.length;j++)rod(g,path[j-1],path[j],.009,silver);
        box(g,x,.607,-.02,.027,.018,.313,brown);
      }
      for(const z of [-.14,.16])rod(g,[-.254,.425,z],[.254,.425,z],.013,silver);
      break;
    }
    case 'vip-table':{
      for(const x of [-.74,.74]){
        const table=group(g,x,0,0);table.name='拼接桌单元';
        cylinder(table,0,.019,0,.54,.038,.54,dark,48);
        cylinder(table,0,.375,0,.088,.702,.088,dark);
        box(table,0,.71,0,.55,.05,.36,dark);
        const top=new T.Shape();
        top.moveTo(-.69,-.46);top.lineTo(.69,-.46);top.quadraticCurveTo(.729,-.46,.729,-.42);
        top.lineTo(.729,.42);top.quadraticCurveTo(.729,.46,.69,.46);top.lineTo(-.69,.46);
        top.quadraticCurveTo(-.729,.46,-.729,.42);top.lineTo(-.729,-.42);top.quadraticCurveTo(-.729,-.46,-.69,-.46);
        slab(table,top,.731,.035,maple,.007);
        for(const s of [-1,1])box(table,0,.823,s*.035,.165,.115,.006,s===1?'#bb9b76':white).rotation.x=-s*.54;
      }
      box(g,.12,.822,.05,.215,.097,.13,'#ad97b0');
      box(g,.12,.89,.05,.123,.071,.014,white).rotation.z=.19;
      h.plant(g,-.09,.78,-.086,.22);
      break;
    }
    case 'vip-side':
    case 'vip-screen':{
      const folding=it.type==='vip-screen';
      const glass=new T.MeshStandardMaterial({color:0xc7ceca,opacity:.42,transparent:true,depthWrite:false,roughness:.55});
      const height=folding?1.97:1.29;
      const length=folding?.794:.99;
      const blades=folding?3:2;
      for(let i=0;i<blades;i++){
        const panelGroup=group(g,folding?0:(i-.5)*length,0,folding?(i-1)*.72:0);
        panelGroup.name='金属屏扇 '+(i+1);
        panelGroup.rotation.y=folding?Math.PI/2+(i%2?-.43:.43):0;
        box(panelGroup,0,height/2+.06,0,length-.035,height-.035,.012,glass).castShadow=false;
        for(const s of [-1,1]){
          box(panelGroup,s*length/2,height/2+.06,0,.024,height,.035,silver);
          box(panelGroup,0,s===1?height+.06:.06,0,length,.032,.044,silver);
          cylinder(panelGroup,s*(length/2-.032),.031,0,.059,.032,.059,dark).rotation.x=Math.PI/2;
          for(const y of [.09,height+.03])box(panelGroup,s*(length/2-.038),y,0,.081,.063,.049,silver);
        }
        for(let j=1;j<36;j++){
          if(folding)box(panelGroup,(j/36-.5)*length,height/2+.06,0,.0055,height-.032,.019,silver);
          else box(panelGroup,0,j*height/36+.06,0,length,.006,.018,silver);
        }
        if(folding)for(let j=0;j<2;j++){
          const material=poster(i*2+j);
          for(const s of [-1,1])panel(panelGroup,j?.065:-.054,j?.687:1.52,s*.027,.436,.73,material,s===1?0:Math.PI);
        }
      }
      break;
    }
    case 'booth-column':
      cylinder(g,0,2.22,0,.78,4.44,.78,white,64);
      cylinder(g,0,.032,0,.795,.064,.795,dark,64);
      break;
    case 'resin':{
      for(let i=0;i<5;i++){
        const shape=new T.Shape();
        for(let j=0;j<=48;j++){
          const t=.007+.986*j/48,a=counterAngle(i,t),r=counterRadius(t,i);
          const point=[r*Math.sin(a),-r*Math.cos(a)];
          if(j===0)shape.moveTo(...point);else shape.lineTo(...point);
        }
        for(let j=48;j>=0;j--){
          const a=counterAngle(i,.007+.986*j/48);
          shape.lineTo(.423*Math.sin(a),-.423*Math.cos(a));
        }
        shape.closePath();slab(g,shape,.721,.068,maple,.006).name=i>=3?'靠展位收口板':'环柱弧桌 '+(i+1);
        if(i>=3)continue;
        const bay=group(g);bay.rotation.y=counterAngle(i,.5);
        box(bay,0,.36,.82,.079,.72,.66,'#655342');
        box(bay,.3,.268,.83,.42,.536,.406,'#ba9167');
        box(bay,.3,.406,1.037,.12,.028,.009,dark);
        box(bay,-.31,.292,.8,.305,.584,.44,'#e4dbcb');
        box(bay,-.31,.285,1.024,.276,.51,.014,'#343435');
        for(let j=0;j<6;j++){
          const a=counterAngle(i,.17+j*.132),r=counterRadius(.17+j*.132)-.14;
          const x=r*Math.sin(a),z=r*Math.cos(a);
          if(i===2&&Math.abs(z)<.3)continue;
          if(j%2)cylinder(g,x,.818,z,.115,.047,.115,'#ae7f4d');
          else box(g,x,.824,z,.136,.058,.116,[white,'#7e978e','#d19173'][i]).rotation.y=a;
        }
        box(bay,.29,.915,.74,.23,.24,.018,white).rotation.x=-.16;
      }
      break;
    }
    case 'resin-printer':{
      box(g,0,.04,0,.444,.08,.444,dark);
      for(const x of [-.21,.21])for(const z of [-.21,.21])box(g,x,.31,z,.025,.58,.025,silver);
      const amber=new T.MeshStandardMaterial({color:0xb8531a,transparent:true,opacity:.72,roughness:.28});
      box(g,0,.325,0,.414,.532,.414,amber);
      box(g,0,.206,0,.31,.04,.3,dark);
      box(g,0,.604,0,.45,.025,.45,silver);
      box(g,0,.736,0,.26,.24,.016,white).rotation.x=-.28;
      break;
    }
    case 'lamp-body':{
      const [[x,z],...segments]=it.shellOutline;
      const shape=new T.Shape();
      shape.moveTo(x,-z);
      for(const [a,b,c,d,e,f] of segments)shape.bezierCurveTo(a,-b,c,-d,e,-f);
      shape.closePath();
      const finish=new T.MeshStandardMaterial({color:0xd9d5cc,metalness:.24,roughness:.4});
      slab(g,shape,.018,.109,finish,.018).name='三瓣连体灯壳';
      break;
    }
    case 'pendant':{
      const glow=new T.MeshBasicMaterial({color:0xffe1ab});
      cylinder(g,0,.002,0,1.36,.032,1.36,glow,64).name='暖光圆形扩散面';
      for(let i=0;i<3;i++){
        const a=i*2*Math.PI/3,x=.48*Math.sin(a),z=.48*Math.cos(a);
        rod(g,[x,.143,z],[x,.97,z],.006,silver).name='独立吊线 '+(i+1);
        cylinder(g,x,.97,z,.052,.026,.052,silver);
      }
      break;
    }
    default:return false;
  }
  return true;
};
