// Local exhibition models. The rectified graphic panels at the end are sampled
// from the numbered reference photographs; everything else is geometric.
(() => {
  const toolsFor = new WeakMap();

  function getTools(T) {
    if (toolsFor.has(T)) return toolsFor.get(T);
    const materials = new Map();
    const geometries = new Map();
    const geometry = (key, build) => {
      if (!geometries.has(key)) geometries.set(key, build());
      return geometries.get(key);
    };
    function material(color) {
      if (typeof color === 'object') return color;
      if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.78 }));
      return materials.get(color);
    }
    function surface(key, w, h, draw, backdrop = '#f8f6ee', luminous = false) {
      if (materials.has(key)) return materials.get(key);
      if (typeof document === 'undefined') return material(backdrop);
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = backdrop; ctx.fillRect(0, 0, w, h); draw(ctx);
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
      const paint = new T.MeshStandardMaterial({ map, roughness: 0.8 });
      if (luminous) { paint.emissive.set(0xffffff); paint.emissiveMap = map; paint.emissiveIntensity = 0.38; }
      materials.set(key, paint);
      return paint;
    }
    function plate(name) {
      const [w, h, colors, pixels] = artwork[name];
      return surface(name, w, h, ctx => {
        const palette = atob(colors), indices = atob(pixels), data = ctx.createImageData(w, h);
        for (let p = 0; p < indices.length; p++) {
          const i = 3 * indices.charCodeAt(p);
          data.data[p*4] = palette.charCodeAt(i); data.data[p*4+1] = palette.charCodeAt(i+1);
          data.data[p*4+2] = palette.charCodeAt(i+2); data.data[p*4+3] = 255;
        }
        ctx.putImageData(data, 0, 0);
      }, '#ddd5bb', /screen|Display/.test(name));
    }
    function label(text, ink, paper, ratio = 6) {
      const w = 384, h = Math.round(w/ratio);
      return surface(text+ink+paper, w, h, ctx => {
        ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = 'bold ' + h*0.68 + 'px system-ui, sans-serif';
        ctx.fillText(text, w/2, h/2, w*0.97);
      }, paper);
    }
    function part(parent, geom, paint, x, y, z) {
      const mesh = new T.Mesh(geom, material(paint));
      mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
      parent.add(mesh); return mesh;
    }
    function box(g,x,y,z,w,h,d,c) {
      const obj = part(g, geometry('box', () => new T.BoxGeometry(1,1,1)),c,x,y,z);
      obj.scale.set(w,h,d); return obj;
    }
    function panel(g,x,y,z,w,h,m,angle=0) {
      const obj = part(g,geometry('plane',()=>new T.PlaneGeometry(1,1)),m,x,y,z);
      obj.scale.set(w,h,1); obj.rotation.y=angle; obj.castShadow=false; return obj;
    }
    function cylinder(g,x,y,z,w,h,d,c,n=20) {
      const obj=part(g,geometry('cyl'+n,()=>new T.CylinderGeometry(0.5,0.5,1,n)),c,x,y,z);
      obj.scale.set(w,h,d); return obj;
    }
    function oval(g,x,y,z,w,h,d,c) {
      const obj=part(g,geometry('orb',()=>new T.SphereGeometry(0.5,12,9)),c,x,y,z);
      obj.scale.set(w,h,d); return obj;
    }
    function rod(g,a,b,r,c,n=8) {
      const from=new T.Vector3(...a), to=new T.Vector3(...b), dir=to.clone().sub(from);
      const mid=from.add(to).multiplyScalar(0.5);
      const obj=cylinder(g,mid.x,mid.y,mid.z,r*2,dir.length(),r*2,c,n);
      obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()); return obj;
    }
    function tube(g,pts,r,c) {
      const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
      return part(g,new T.TubeGeometry(curve,16,r,8,false),c,0,0,0);
    }
    function group(g,x=0,y=0,z=0) {
      const child=new T.Group(); child.position.set(x,y,z); g.add(child); return child;
    }
    function horizontalShape(g,shape,paint,y) {
      const obj=part(g,new T.ShapeGeometry(shape,12),paint,0,y,0); obj.rotation.x=-Math.PI/2; return obj;
    }
    function rug(g,w,d,r,paint) {
      const x=-w/2,y=-d/2,s=new T.Shape();
      s.moveTo(x+r,y); s.lineTo(-x-r,y); s.quadraticCurveTo(-x,y,-x,y+r); s.lineTo(-x,-y-r);
      s.quadraticCurveTo(-x,-y,-x-r,-y); s.lineTo(x+r,-y); s.quadraticCurveTo(x,-y,x,-y-r);
      s.lineTo(x,y+r); s.quadraticCurveTo(x,y,x+r,y);
      return horizontalShape(g,s,paint,0.022);
    }
    const maple = surface('maple',96,128,ctx=>{
      for(let i=0;i<53;i++) {
        const x=(i*61)%96;
        ctx.strokeStyle=i%3?'rgba(117,67,33,.075)':'rgba(252,235,182,.13)';
        ctx.lineWidth=i%6===0?2:0.8;ctx.beginPath();ctx.moveTo(x,0);
        ctx.bezierCurveTo(x+(i%4),44,x-(i%5),91,x+1,128);ctx.stroke();
      }
    },'#d6b184');
    const glass=new T.MeshStandardMaterial({color:0xa9c3c2,roughness:0.22,metalness:0.1,transparent:true,opacity:0.105,depthWrite:false,side:T.DoubleSide});
    function pane(g,x,y,z,w,h,d) {
      const obj=box(g,x,y,z,w,h,d,glass);obj.castShadow=false;obj.receiveShadow=false;obj.renderOrder=1;return obj;
    }
    function woodChair(g,x,z) {
      const c=group(g,x,0,z);
      const seat=cylinder(c,0,0.45,0,0.43,0.05,0.42,'#ceac86');seat.rotation.y=0.15;
      const back=oval(c,0,0.71,0.18,0.46,0.29,0.065,'#be956f');back.rotation.x=0.1;
      for(const a of [-1,1]) {
        for(const b of [-1,1]) rod(c,[a*0.19,0.02,b*0.2],[a*0.145,0.44,b*0.14],0.014,'#ac835a');
        rod(c,[a*0.15,0.44,0.14],[a*0.175,0.72,0.18],0.013,'#a97c52');
      }
    }
    function plant(g,x,y,z,h) {
      cylinder(g,x,y+h*0.13,z,h*0.31,h*0.26,h*0.31,'#d9d1bf');
      for (let i=0;i<7;i++){
        const a=i*2.4, r=h*(0.14+i%3*0.032);
        const end=[x+Math.sin(a)*r,y+h*(0.55+i%4*0.105),z+Math.cos(a)*r];
        rod(g,[x,y+h*0.23,z],end,h*0.009,'#647647',5);
        const leaf=oval(g,...end,h*0.15,h*0.32,h*0.09,i%2?'#405f3b':'#6e854a');
        leaf.rotation.z=-Math.sin(a)*0.78;leaf.rotation.x=Math.cos(a)*0.78;
      }
    }
    function logo(g,w) {
      // The V2FUN mark consists of a V-hand and five freestanding cut letters.
      const letters={
        V:[[0,1],[.23,1],[.42,.24],[.69,1],[.94,1],[.53,0],[.29,0]],
        '2':[[.02,.77],[.12,.96],[.35,1.03],[.62,1.01],[.82,.9],[.87,.71],[.77,.5],[.35,.21],[.86,.21],[.83,0],[.01,0],[.04,.2],[.52,.55],[.64,.68],[.64,.77],[.54,.82],[.36,.82],[.25,.74],[.22,.67]],
        F:[[.05,0],[.15,1],[.97,1],[.94,.78],[.38,.78],[.36,.59],[.85,.59],[.82,.38],[.34,.38],[.3,0]],
        U:[[.12,1],[.37,1],[.3,.39],[.32,.26],[.42,.19],[.55,.2],[.65,.27],[.69,.41],[.75,1],[1,1],[.93,.36],[.84,.16],[.69,.04],[.47,-.01],[.25,.02],[.11,.13],[.06,.28]],
        N:[[.03,0],[.13,1],[.38,1],[.72,.37],[.79,1],[1.01,1],[.91,0],[.68,0],[.33,.65],[.26,0]]
      };
      const segment=group(g);segment.scale.setScalar(w/6.33);segment.position.x=-w/2;
      const paint='#282822';
      function silhouette(points,offset) {
        const s=new T.Shape();points.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();
        return part(segment,new T.ExtrudeGeometry(s,{depth:0.11,bevelEnabled:false}),paint,offset,0,0);
      }
      const hand=silhouette([[.08,.86],[.03,.96],[.02,1.12],[.12,1.2],[.23,1.2],[.32,1.12],[.58,.72],[.77,1.1],[.86,1.19],[.96,1.19],[1.05,1.11],[1.05,1.01],[.83,.53],[.99,.56],[1.06,.48],[1.05,.17],[.92,.05],[.69,0],[.36,.07],[.2,.24],[.13,.48],[.19,.57],[.44,.49]],0);
      hand.scale.setScalar(1.07);
      ['V','2','F','U','N'].forEach((ch,i)=>silhouette(letters[ch],1.25+i*1.025));
    }
    function standee(g,x,z,width,height,paint=plate('eventPoster'),angle=0) {
      const stand=group(g,x,0,z);stand.rotation.y=angle;
      for(const sign of [-1,1]) box(stand,sign*width*0.42,0.03,0,0.045,0.055,0.31,'#494843');
      box(stand,0,height/2+0.055,0,width,height,0.043,'#292b2a');
      panel(stand,0,height/2+0.055,0.023,width*0.984,height*0.988,paint);
    }
    const result={T,surface,material,geometry,plate,label,part,box,panel,cylinder,oval,rod,tube,group,rug,maple,glass,pane,woodChair,plant,logo,standee};
    toolsFor.set(T,result);return result;
  }

  const exhibits={
    stage(g,h) {
      const {box,panel,group,plant,logo,plate,standee,maple}=h;
      box(g,0,0.12,-0.06,6.6,0.24,1.88,maple);box(g,0,1.8,-0.93,6.54,3.16,0.12,maple);
      for(const x of [-3.23,3.23])box(g,x,1.74,-0.03,0.14,3.39,1.95,maple);
      box(g,0,3.33,-0.04,6.6,0.14,1.92,maple);
      box(g,0,1.76,-0.82,3.13,1.79,0.065,'#302d28');
      panel(g,0,1.76,-0.785,3.09,1.75,plate('stageDisplay'));
      const low=group(g,-1.95,0.27,0.1);box(low,0,0.035,0,1.23,0.07,0.22,'#282822');
      const mark=group(low,0,0.065,0.015);logo(mark,1.12);
      box(g,2.56,0.305,-0.32,0.87,0.13,0.32,'#ece4d3');plant(g,2.54,.37,-.32,.37);
      standee(g,-2.89,0.95,0.78,1.78,plate('eventPoster'),-0.15);
    },
    seating(g,h) {
      const {T,rug,part,geometry}=h;rug(g,6.5,5.2,.65,'#86954d');
      const profile=[[0,0.02],[.213,.02],[.24,.04],[.249,.085],[.25,.38],[.246,.424],[.233,.445],[.209,.451],[0,.451]];
      const seat=geometry('stool',()=>new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),24));
      for(let row=0;row<5;row++)for(let col=0;col<6;col++){
        const x=(col-2.5)*0.97 + ((row+col)%3-1)*.065;
        const z=(row-2)*0.93 + ((row*5+col)%3-1)*.09;
        const color=['#dfb834','#c1b64e','#e6bf3e','#a9aa57'][(col*7+row*3+row*col)%4];
        const stool=part(g,seat,color,x,.023,z);stool.scale.z=.93+((col+row)%3)*.05;
        stool.name='圆凳 '+String(row*6+col+1).padStart(2,'0');
      }
    },
    maker(g,h) {
      const {box,rug,maple}=h;
      rug(g,2.4,2.1,.03,'#c1a750');
      box(g,0,1.075,-1,2.4,2.15,.08,maple);box(g,1.16,1.075,0,.08,2.15,2.08,maple);
    },
    music(g,h) {
      const {box,panel,plate,label,rug,cylinder,oval,rod}=h; const pink='#c44e84';
      rug(g,2.4,2.1,.025,'#c4b09d');
      box(g,0,1.075,-1,2.4,2.15,.09,pink);box(g,1.153,1.075,.01,.09,2.15,2.07,pink);
      panel(g,-.02,1.19,-.949,2.17,1.71,plate('musicians'));
      panel(g,1.104,1.9,0,1.72,.15,label('科技乐队  TECH FOR MUSIC','#f7e9eb',pink,9),-Math.PI/2);
      const colors=['#343747','#4e2d49','#795095','#242b3c','#cc749b','#b44744','#2d3544','#97466b','#394984'];
      for(let j=0;j<3;j++){
        box(g,1.05,.60+j*.42,0,.16,.035,1.62,'#e16e9c');
        for(let i=0;i<3;i++){
          const z=(i-1)*.53, y=.772+j*.42;
          const disc=cylinder(g,1.075,y,z,.296,.027,.296,colors[3*j+i],24);disc.rotation.z=Math.PI/2;
          const hub=cylinder(g,1.054,y,z,.062,.02,.062,'#cfb698');hub.rotation.z=Math.PI/2;
        }
      }
      box(g,-.32,.43,.18,.45,.86,.43,'#a9a29a');
      const body=oval(g,-.32,1.03,.18,.29,.36,.085,'#f5eee1');body.rotation.z=-.18;
      oval(g,-.28,1.13,.18,.21,.28,.075,'#f6f1e6');
      rod(g,[-.27,1.13,.18],[.036,1.66,.18],.024,'#ece6d9');
      rod(g,[-.27,1.09,.23],[.04,1.65,.23],.008,'#9f9589');
      box(g,-.31,1.04,.225,.1,.055,.015,'#3a3937');
      rod(g,[.4,.03,.38],[.4,1.29,.38],.011,'#36332f');
      rod(g,[.4,1.28,.38],[.31,1.32,.38],.023,'#403e36');
      for(let i=0;i<3;i++){const a=i*2.094;rod(g,[.4,.105,.38],[.4+.19*Math.sin(a),.018,.38+.19*Math.cos(a)],.01,'#33352f');}
    },
    discovery(g,h){
      h.rug(g,2.5,2,.05,'#d58c56');h.box(g,0,1,-.95,2.5,2,.08,'#ebe4d6');
      h.panel(g,0,1.17,-.90,2.34,1.56,h.plate('discoveryWall'));
      h.box(g,1.19,.99,0,.07,1.98,1.9,'#e1dacc');h.box(g,.02,.74,-.54,2.25,.07,.62,h.maple);
      h.box(g,1,.38,-.53,.1,.75,.63,h.maple);h.woodChair(g,.30,.19);
    },
    pet(g,h){glassRoom(g,h,2.5,2.2,2.15,false);h.panel(g,0,1.16,-1.04,2.36,1.72,h.plate('catPictures'));},
    lounge(g,h,item){
      h.box(g,0,.08,0,item.w,.16,item.d,h.maple);
      glassRoom(h.group(g,0,.16,0),h,item.w,item.d,2.35,true);
    },
    catTree(g,h){for(let i=0;i<3;i++){const x=i%2?.18:-.12;h.cylinder(g,x,.20+i*.34,0,.10,.39,.10,'#bfa77a');h.oval(g,x,.37+i*.35,0,.54,.09,.5,['#c2a7a5','#95aba5','#eed4c4'][i]);}h.box(g,0,.08,0,.78,.16,.61,'#c5b8aa');},
    cat(g,h){const c='#b77746';h.oval(g,0,.21,0,.33,.37,.42,c);h.oval(g,0,.38,.13,.27,.24,.22,c);
      for(const s of [-1,1]){const ear=h.part(g,new h.T.ConeGeometry(.058,.12,3),c,s*.086,.50,.13);ear.rotation.z=-s*.23;
        h.oval(g,s*.052,.395,.233,.037,.024,.012,'#4a443c');}
      h.tube(g,[[.12,.18,-.12],[.22,.08,-.2],[.24,.04,0],[.16,.05,.17]],.035,c);},
    litter(g,h){h.oval(g,0,.25,0,.49,.48,.64,'#e6e4d9');h.oval(g,0,.25,.246,.31,.3,.17,'#7b807b');},
    catBed(g,h){h.oval(g,0,.11,0,.56,.18,.45,'#e7b6a9');for(let i=0;i<6;i++)h.oval(g,(i-2.5)*.075,.19,-.15,.08,.25,.12,i%2?'#d08889':'#efdfcf');},
    beanbag(g,h){const seat=h.oval(g,0,.27,0,.8,.56,.77,'#d5a15c');seat.rotation.x=-.2;h.oval(g,0,.43,-.18,.63,.43,.43,'#d9a863');},
    v2sign(g,h){
      const display=h.group(g,0,0,-1.85);
      h.box(display,0,.09,.48,2.3,.18,.4,'#272a28');const l=h.group(display,0,.19,.51);h.logo(l,2.13);
      const schedule=h.surface('P31-schedule',384,960,ctx=>{
        const sky=ctx.createLinearGradient(0,0,0,960);sky.addColorStop(0,'#171d24');sky.addColorStop(1,'#1b3b5e');
        ctx.fillStyle=sky;ctx.fillRect(0,0,384,960);
        ctx.fillStyle='#eef8ff';ctx.font='bold 30px system-ui';ctx.fillText('V2FUN',34,70);
        ctx.font='bold 44px system-ui';ctx.fillText('活动日程',32,155);
        for(let i=0;i<6;i++){
          const y=237+i*110;ctx.fillStyle='#7ecbea';ctx.font='bold 22px system-ui';ctx.fillText('0'+(i+1),34,y);
          ctx.fillStyle='#e4edf5';ctx.fillRect(91,y-15,165+i%3*29,10);
          ctx.fillStyle='#859bae';ctx.fillRect(92,y+15,227,5);ctx.fillRect(92,y+34,143+i*14,5);
        }
      });
      for(const x of [-1.38,1.38])h.standee(g,x,-.23,.83,2.03,x<0?schedule:h.plate('eventPoster'),-x*.06);
      for(let i=-5;i<=5;i++)h.box(display,i*.17,1,-.37,.012,2,.012,'#8d9091');
      for(let i=0;i<13;i++)h.box(display,0,.10+i*.15,-.37,1.8,.012,.012,'#8d9091');h.plant(display,.33,0,-.51,1.42);},
    entranceMap(g,h){h.cylinder(g,-.75,.22,0,.84,.44,.7,'#d78164');h.cylinder(g,-.27,.22,0,.80,.44,.7,'#d78164');
      h.standee(g,-.56,0,1.04,1.65,h.label('空间导览','#414944','#e1d9c6',2));
      h.standee(g,.65,.07,.83,1.83);h.cylinder(g,1.16,.26,-.37,.53,.52,.53,'#a895ae');}
  };
  function glassRoom(g,h,w,d,height,orange){
    h.rug(g,w,d,.04,orange?'#cf9472':'#e2d7bb');
    for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])h.box(g,x,height/2,z,.055,height,.055,'#484d4b');
    for(const z of [-d/2,d/2]){h.box(g,0,height,z,w,.064,.06,'#414443');h.box(g,0,.035,z,w,.05,.055,'#555853');h.pane(g,0,height/2,z,w,height,.018);}
    for(const x of [-w/2,w/2]){h.box(g,x,height,0,.065,.065,d,'#414443');h.pane(g,x,height/2,0,.018,height,d);}
    h.box(g,0,height/2,d/2,.045,height,.05,'#5b5c53');
  }
  window.newFixture=(T,it)=>{
    const tools=getTools(T);
    if(!window.bannerArt){
      const prints=window.printPixels.map(([w,h,encoded],n)=>tools.surface('print'+n,w,h,ctx=>{
        const rgb=atob(encoded), bitmap=ctx.createImageData(w,h);
        for(let i=0;i<w*h;i++){
          for(let j=0;j<3;j++)bitmap.data[i*4+j]=rgb.charCodeAt(i*3+j);
          bitmap.data[i*4+3]=255;
        }
        ctx.putImageData(bitmap,0,0);
      }));
      window.barMenu=prints.pop();window.bannerArt=prints;
    }
    const g=new T.Group();window.buildDetails(g,it,tools);return g;
  };
  window.makeExhibit=(T,type,item)=>{if(!exhibits[type])return null;const g=new T.Group();exhibits[type](g,getTools(T),item);return g;};
  const artwork=window.ROOM_ARTWORK;
})();
