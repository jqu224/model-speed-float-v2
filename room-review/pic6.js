// Local +Z faces visitors for P78 through P80.
window.makePicSix=(g,it,h)=>{
  const {T,box,panel,part,rod,tube,cylinder,oval,maple,label,surface,plate}=h;
  const steel='#aba8a1',black='#302e2b',paper='#f8f4e8';
  function photo(key){
    const [w,h,encoded]=window.wallArt[key];
    return surface('wall-'+key,w,h,ctx=>{
      const pixels=ctx.createImageData(w,h),rgb=atob(encoded);
      for(let i=0,j=0;i<pixels.data.length;i++)pixels.data[i]=i%4===3?255:rgb.charCodeAt(j++);
      ctx.putImageData(pixels,0,0);
    });
  }
  function sign(text,x,y,w,height,ink,bg,z=.03){
    box(g,x,y,z,w,height,.023,bg);
    panel(g,x,y,z+.012,w,height,label(text,ink,bg,w/height));
  }
  function pegboard(main){
    const width=it.w,canvas='#e4c7a2',bag=main?'#df884b':'#303445';
    box(g,0,.52,.022,width,1.04,.044,canvas);
    for(let x=-width/2+.079;x<width/2-.04;x+=.104)
      for(let y=.068;y<1;y+=.102)
        rod(g,[x,y,.044],[x,y,.046],.007,'#684938',10);
    const cx=main?-.045:-.31;
    for(let i=0;i<(main?4:2);i++){
      const y=.1+i*(main?.205:.39)+(main?0:.28);
      box(g,cx,y,.116,.62,.015,.145,maple);
      for(const dx of [-.23,.23])rod(g,[cx+dx,y-.07,.05],[cx+dx,y-.01,.145],.005,steel);
      for(let j=0;j<3;j++){
        const x=cx-.195+j*.19,ht=.082+((i*2+j)%3)*.038;
        const color=['#9ca69a','#f8e9cd','#766156','#423839','#b87c5c'][(i+j)%5];
        if(main&&(i===3||i===1)){
          cylinder(g,x,y+.008+ht/2,.11,.082,ht,.082,color);
          cylinder(g,x,y+.014+ht,.11,.086,.012,.086,paper);
        }else{
          box(g,x,y+.011+ht/2,.114,.131,ht,.055,color).rotation.x=-.13;
          box(g,x,y+.044,.145,.075,.008,.006,paper);
        }
      }
    }
    const x=main?.617:.47;
    rod(g,[x,.79,.04],[x,.79,.1],.01,steel);
    tube(g,[[x-.12,.52,.106],[x,.8,.1],[x+.12,.52,.106]],.015,bag);
    box(g,x,.443,.1,.309,.34,.077,bag).rotation.z=-.06;
    for(const dx of [-.146,.146])oval(g,x+dx,.443,.098,.056,.337,.09,bag);
    panel(g,x,.464,.143,.235,.07,label('1 / 1   HOUSE',paper,bag,3.4));
    if(main){
      const title=surface('bamboo-title',640,100,c=>{
        c.clearRect(0,0,640,100);c.fillStyle=black;c.font='bold 76px sans-serif';
        c.fillText('AI Creator Hub',0,78,635);
      });
      title.alphaTest=.45;
      panel(g,-.203,1.244,.015,1.19,.19,title);
      sign('创造者中心',-.632,1.12,.34,.061,black,'#d6b184');
      panel(g,-.595,.52,.052,.364,.95,plate('woodNotice'));
    }else{
      sign('CUSTOM PRINTING',-.41,.084,.62,.08,black,canvas,.06);
      sign('AI Creator Hub',.688,.095,.305,.093,black,'#bcc2c1',.06);
    }
  }
  switch(it.id){
    case 'stage-roll':{
      const blue='#254587';
      sign('即兴造趣',.151,1.85,.483,.15,paper,blue);
      sign('纸卷互动',-.144,1.717,.456,.15,paper,blue);
      box(g,.17,1.613,.033,.41,.019,.026,blue).rotation.z=.345;
      box(g,0,1.332,.076,.79,.023,.157,maple);
      for(const x of [-.371,.371])box(g,x,1.275,.08,.022,.116,.14,maple);
      rod(g,[-.39,1.241,.09],[.39,1.241,.09],.017,steel);
      rod(g,[-.355,1.241,.09],[.355,1.241,.09],.061,'#ba9264',36);
      const sheet=new T.PlaneGeometry(.698,1.21,18,24),pos=sheet.attributes.position;
      for(let i=0;i<pos.count;i++){
        const u=pos.getX(i)/.698+.5,v=.5-pos.getY(i)/1.21;
        const curl=v**7*(.2+.8*u**6);
        pos.setXYZ(i,pos.getX(i)-.06*curl,pos.getY(i)+.051*curl,.006*Math.sin(13*u)+.131*curl);
      }
      sheet.computeVertexNormals();
      const mat=photo('roll');mat.side=T.DoubleSide;
      part(g,sheet,mat,0,.615,.032).name='涂鸦纸卷';
      break;
    }
    case 'stage-links':{
      const lime='#acc367';
      sign('资源链接',.026,1.85,.47,.15,black,lime);
      box(g,-.238,1.701,.028,.225,.017,.021,lime).rotation.z=-.45;
      box(g,.3,1.657,.024,.643,.144,.026,lime);
      panel(g,.3,1.657,.038,.62,.119,label('AI 搭子 Loading中…',black,paper,5.2));
      box(g,.503,1.589,.021,.07,.07,.02,lime).rotation.z=.785;
      box(g,0,.663,.022,1.46,1.326,.044,steel);
      panel(g,0,.663,.045,1.45,1.315,photo('links'));
      for(const [u,v] of [[.14,.207],[.31,.258],[.676,.21],[.818,.343],[.051,.51],[.159,.708],[.328,.709],[.44,.69],[.79,.741],[.91,.15]])
        rod(g,[(u-.5)*1.45,(1-v)*1.315,.045],[(u-.5)*1.45,(1-v)*1.315,.061],.018,black,16);
      break;
    }
    case 'wood-main':case 'wood-side':pegboard(it.id==='wood-main');break;
    case 'wood-tables':{
      for(const [x,y,w] of [[-.28,.673,.72],[.36,.82,.56]]){
        box(g,x,y-.02,0,w,.04,.56,maple);
        for(const dx of [-1,1])box(g,x+dx*(w/2-.02),y/2,0,.035,y-.06,.55,maple);
      }
      const bulb=new T.MeshStandardMaterial({color:0xffdfa2,emissive:0xffb338,emissiveIntensity:1.4});
      oval(g,-.134,.981,-.104,.119,.19,.119,bulb);
      cylinder(g,-.134,.786,-.104,.129,.226,.129,black);
      for(let i=0;i<14;i++){
        const a=2*Math.PI*i/14;
        tube(g,[[.07,.88],[.136,.98],[.073,1.1]].map(([r,y])=>[-.134+r*Math.cos(a),y,-.104+r*Math.sin(a)]),.011,'#815632');
      }
      for(let i=0;i<8;i++){
        const arch=part(g,new T.TorusGeometry(.129,.019,6,20,Math.PI),i%2?maple:black,-.136,.697,.024+.025*i);
        arch.name='拱形样品 '+i;
      }
      for(let i=0;i<4;i++)box(g,-.442,.683+i*.012,.146,.28,.012,.184,['#365582','#d07754','#f4cf75',paper][i]).rotation.y=i*.07;
      for(let i=0;i<3;i++)cylinder(g,-.559+i*.106,.723,-.104,.085,.1,.085,paper);
      break;
    }
    case 'wood-printer':{
      box(g,0,.278,0,.343,.556,.371,'#413f3d');
      for(const x of [-.161,.161])box(g,x,.28,.18,.024,.556,.032,steel);
      for(const y of [.019,.543])box(g,0,y,.18,.328,.027,.032,steel);
      const glass=new T.MeshStandardMaterial({color:0x242122,roughness:.18,metalness:.27});
      box(g,0,.28,.186,.294,.496,.012,glass);
      box(g,0,.072,.196,.165,.009,.017,steel);
      sign('3D PRINTING',0,.15,.19,.045,paper,black,.195);
      for(let i=0;i<7;i++)box(g,-.173,.092+i*.021,0,.005,.008,.208,black);
      for(const s of [-1,1])box(g,0,.665,s*.045,.317,.234,.006,paper).rotation.x=-s*.39;
      panel(g,0,.666,.051,.303,.213,plate('woodNotice')).rotation.x=-.39;
      break;
    }
    default:return false;
  }
  return window.batchFixture(g,h);
};
