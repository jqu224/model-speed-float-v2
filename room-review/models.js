// Parametric exhibition furniture and objects, traced from the local photo set.
// Model units are metres. Each returned group rests on its local XZ plane.
(() => {
  'use strict';
  const libraries = new WeakMap();

  function buildLibrary(T) {
    const oak = '#d9b889', edge = '#bd976a', ivory = '#f4f1e7';
    const gunmetal = '#303436', black = '#242523', silver = '#b9bebc';
    const templates = new Map(), primitives = new Map(), hues = new Map();
    const surfaces = {
      matte: new T.MeshStandardMaterial({ vertexColors: true, roughness: .83 }),
      metal: new T.MeshStandardMaterial({ vertexColors: true, roughness: .43, metalness: .36 }),
      sheet: new T.MeshStandardMaterial({ vertexColors: true, roughness: .87, side: T.DoubleSide }),
      lit: new T.MeshBasicMaterial({ vertexColors: true })
    };

    function cached(key, create) {
      if (!primitives.has(key)) primitives.set(key, create());
      return primitives.get(key);
    }
    function compose(pos, rot, scale) {
      const q = rot.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...rot));
      return new T.Matrix4().compose(new T.Vector3(...pos), q, new T.Vector3(...scale));
    }
    function makeParts() {
      const parts = [];
      let matrix = new T.Matrix4();

      function mesh(geometry, pos, scale, color, rotation = [0,0,0], surface = 'matte') {
        parts.push({ geometry, matrix: matrix.clone().multiply(compose(pos, rotation, scale)), color, surface });
      }
      function at(x, y, z, yaw, run, scale = 1) {
        const previous = matrix;
        matrix = previous.clone().multiply(compose([x,y,z], [0,yaw,0], [scale,scale,scale]));
        run();
        matrix = previous;
      }
      function box(x,y,z,w,h,d,color, rotation = [0,0,0], surface) {
        mesh(cached('box', () => new T.BoxGeometry(1,1,1)),[x,y,z],[w,h,d],color,rotation,surface);
      }
      function ellipsoid(x,y,z,rx,ry,rz,color,rot = [0,0,0],surface) {
        mesh(cached('orb', () => new T.SphereGeometry(1,14,10)),[x,y,z],[rx,ry,rz],color,rot,surface);
      }
      function drum(x,y,z,rt,rb,h,color,n = 24,rot = [0,0,0],surface,depthScale=1) {
        const ratio = Math.round(rt / rb * 10000) / 10000;
        mesh(cached('cyl-'+n+'-'+ratio, () => new T.CylinderGeometry(ratio,1,1,n)),
          [x,y,z],[rb,h,rb*depthScale],color,rot,surface);
      }
      function rod(from,to,radius,color,tip = radius,surface='matte',sides=8) {
        const a = new T.Vector3(...from), b = new T.Vector3(...to);
        const v = b.clone().sub(a), len = v.length();
        if (len < 1e-5) return;
        const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
        drum((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,tip,radius,len,color,sides,q,surface);
      }
      function line(points,r,color,surface='matte') {
        for(let i=1;i<points.length;i++) rod(points[i-1],points[i],r,color,r,surface);
      }
      function torus(x,y,z,r,tube,color,rot=[0,0,0],surface='matte') {
        const ratio = Math.round(tube/r*10000)/10000;
        mesh(cached('ring-'+ratio,()=>new T.TorusGeometry(1,ratio,8,48)),
          [x,y,z],[r,r,r],color,rot,surface);
      }
      function patch(vertices, indices, color, surface='sheet') {
        const g = new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
        g.setIndex(indices);
        g.computeVertexNormals();
        mesh(g,[0,0,0],[1,1,1],color,[0,0,0],surface);
      }
      function finish(name) {
        const group = new T.Group(); group.name = name;
        // Bake local transforms and colour into meshes so an entire forest of leaves or
        // a rack of spools remains one selectable item with only a few draw calls.
        for(const surface of Object.keys(surfaces)) {
          const subset = parts.filter(p=>p.surface===surface);
          if(!subset.length) continue;
          const positions=[], normals=[], colors=[], indices=[];
          const vertex = new T.Vector3(), normal = new T.Vector3();
          for(const part of subset) {
            const { geometry:g, matrix:m, color } = part, p = g.getAttribute('position'), n = g.getAttribute('normal');
            const offset=positions.length/3, normalMatrix=new T.Matrix3().getNormalMatrix(m);
            if(!hues.has(color)) hues.set(color,new T.Color(color));
            const c = hues.get(color);
            for(let i=0;i<p.count;i++) {
              vertex.fromBufferAttribute(p,i).applyMatrix4(m);
              normal.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix);
              positions.push(vertex.x,vertex.y,vertex.z); normals.push(normal.x,normal.y,normal.z);
              colors.push(c.r,c.g,c.b);
            }
            const index=g.getIndex();
            if(index) for(const i of index.array) indices.push(offset+i);
            else for(let i=0;i<p.count;i++) indices.push(offset+i);
          }
          const g = new T.BufferGeometry();
          g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
          g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
          g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
          g.setIndex(indices); g.computeBoundingSphere();
          const m = new T.Mesh(g,surfaces[surface]); m.name = name+'-'+surface;
          m.castShadow=surface!=='lit'; m.receiveShadow=surface!=='lit';
          group.add(m);
        }
        return group;
      }
      return {at,box,ellipsoid,drum,rod,line,torus,patch,mesh,finish};
    }

    function seeded(seed) {
      return () => {seed = (Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296;};
    }
    function leafShape() {
      return cached('leaf',()=>{
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute([0,0,0, -.29,.40,.03, 0,.53,.10, .29,.40,.03, 0,1,-.07],3));
        g.setIndex([0,2,1, 0,3,2, 1,2,4, 2,3,4]); g.computeVertexNormals(); return g;
      });
    }
    function tree(p) {
      const { drum,rod,mesh,box }=p;
      drum(0,.23,0,1.25,1.25,.46,oak,96);
      drum(0,.465,0,1.251,1.251,.018,'#e7cd9d',96);
      drum(0,.59,0,.61,.61,.24,ivory,64);
      drum(0,.713,0,.55,.55,.008,'#a29e79',60);
      drum(0,.721,0,.45,.48,.02,'#738359',48);
      box(-.77,.481,.27,.26,.009,.17,'#f5ece2',[0,.26,0]);
      const rnd=seeded(417), leaf=leafShape();
      const greens=['#618045','#6e8a51','#82965a','#48633e','#58774b','#8c9d64','#476644'];
      function foliage(at,size,yaw,tilt) {
        mesh(leaf,at,[size*.74,size,size],greens[Math.floor(rnd()*greens.length)],[tilt,yaw,(rnd()-.5)*1.6],'sheet');
      }
      for(let i=0;i<65;i++) {
        const a=rnd()*Math.PI*2, radius=Math.sqrt(rnd())*.43;
        foliage([Math.cos(a)*radius,.725,Math.sin(a)*radius],.13+rnd()*.14,a,.4+rnd()*.7);
      }
      function limb(start,yaw,length,spread,r,depth) {
        const end=[start[0]+Math.cos(yaw)*spread,start[1]+length,start[2]+Math.sin(yaw)*spread];
        rod(start,end,r,'#817260',r*.68,'matte',7);
        if(depth<=1) {
          for(let k=0;k<6;k++) {
            const f=.2+k*.16;
            const point=start.map((v,j)=>v+(end[j]-v)*f);
            foliage(point,.095+rnd()*.085,yaw+(k%2?1.25:-1.25),.3+rnd()*.85);
          }
        }
        if(depth===0) return;
        const branches=depth===1?3:2;
        for(let i=0;i<branches;i++) limb(end,yaw+(i-(branches-1)/2)*1.35+(rnd()-.5)*.7,
          length*(.57+rnd()*.23),spread*.65+.07+rnd()*.07,r*.60,depth-1);
      }
      const base=[.02,.72,-.01];
      for(let i=0;i<5;i++) {
        const a=i*2.40+.2,b=[.18*Math.cos(a),1.44+rnd()*.25,.18*Math.sin(a)];
        rod(base,b,.045,'#77634f',.030,'matte',10);
        limb(b,a,.55+rnd()*.28,.16+rnd()*.22,.033,4);
      }
    }
    function chair(p, mint=false) {
      const {rod,ellipsoid,patch}=p, seat=mint?'#a4c7bc':'#bb936a', leg=mint?'#deded4':'#ba956e';
      for(const s of [-1,1]) for(const t of [-1,1])
        rod([s*.225,.008,t*.205],[s*.16,.43,t*.15],.012,leg,.017,mint?'metal':'matte');
      ellipsoid(0,.437,.02,.235,.035,.215,mint?'#b1cfc3':'#c7a67c');
      for(const s of [-1,1]) rod([s*.17,.43,-.13],[s*.175,.72,-.19],.012,leg,.015);
      patch([[-.216,.55,-.148],[-.222,.755,-.195],[-.16,.792,-.22],[0,.805,-.236],[.16,.792,-.22],[.222,.755,-.195],[.216,.55,-.148],[0,.598,-.212]],
        [0,1,7,1,2,7,2,3,7,3,4,7,4,5,7,5,6,7],seat);
    }
    function bottle(p,x,y,z,c,scale=1) {
      const {drum}=p;
      drum(x,y+.107*scale,z,.041*scale,.041*scale,.19*scale,c,14);
      drum(x,y+.211*scale,z,.029*scale,.041*scale,.025*scale,c,14);
      drum(x,y+.238*scale,z,.026*scale,.026*scale,.03*scale,gunmetal,14);
    }
    function cup(p,x,y,z) {
      p.drum(x,y+.051,z,.036,.027,.098,'#b48a62',16);
      p.drum(x,y+.103,z,.037,.037,.008,ivory,16);
    }
    function laptop(p,x,y,z,angle=0) {
      const {at,box}=p;
      at(x,y,z,angle,()=>{
        box(0,.011,0,.295,.018,.20,'#acb0ae');
        box(0,.024,.006,.238,.004,.075,'#53585c');
        box(0,.024,.063,.076,.003,.027,'#858d91');
        box(0,.116,-.094,.295,.195,.012,gunmetal,[-.14,0,0]);
        box(0,.116,-.087,.26,.163,.004,'#4d6878',[-.14,0,0]);
      });
    }
    function fourLegTable(p,w,d,height=.75) {
      const {box,rod}=p;
      box(0,height-.0225,0,w,.045,d,oak);
      for(const x of [-1,1]) for(const z of [-1,1])
        rod([x*(w*.5-.075),.008,z*(d*.5-.07)],[x*(w*.5-.09),height-.045,z*(d*.5-.08)],.019,ivory,.019,'metal');
    }
    function ellipseTable(p,w,d,h) {
      const {drum,rod}=p;
      drum(0,h-.022,0,w/2,w/2,.044,oak,64,[0,0,0],'matte',d/w);
      const legs=[[-.55,-.45],[.54,-.45],[0,.59]];
      for(const [x,z] of legs) rod([x*w*.53,.018,z*d*.57],[x*w*.42,h-.04,z*d*.4],.031,gunmetal,.022,'metal');
    }
    function workTable(p,round) {
      const {at,box}=p;
      if(round) {
        ellipseTable(p,1.36,1.22,.75);
        for(const a of [-.17,2.0,4.13]) at(Math.sin(a)*.72,0,Math.cos(a)*.72,a+Math.PI,()=>chair(p));
        laptop(p,-.23,.75,-.06,.35); laptop(p,.32,.75,.1,-2.5);
      } else {
        fourLegTable(p,2.30,.85);
        for(const x of [-.59,.59]) for(const s of [-1,1]) at(x,0,s*.65,s===1?Math.PI:0,()=>chair(p));
        laptop(p,-.59,.75,.17,Math.PI+.13); laptop(p,.59,.75,-.15,.05);
        laptop(p,.55,.75,.19,Math.PI-.1); box(-.62,.755,-.2,.26,.01,.18,'#ede9de',[0,-.2,0]);
      }
      cup(p,-.04,.75,-.28); bottle(p,.13,.75,.07,'#8ba39c',.79);
    }
    function bike(p,variant) {
      const {torus,rod,ellipsoid,box,line}=p;
      const pink=variant==='pink', road=variant==='road';
      const color=pink?'#e8a2ac':road?'#d7c8aa':'#d97938', tyre=road?'#725f4e':'#292c2d';
      const radius= road?.312:pink?.242:.282, ax=pink?.48:.49, hubY=radius+.019;
      const aft=[-ax,hubY,0], hub=[ax,hubY,0], crank=[-.04,hubY-.035,0];
      const head=[.34,.78,0], seat=[-.22,.71,0], steer=[.35,.93,0];
      for(const xx of [-ax,ax]) {
        torus(xx,hubY,0,radius,road?.013:pink?.037:.025,tyre);
        torus(xx,hubY,0,radius-.021,.009,silver,[0,0,0],'metal');
        const spokeR=radius-.026;
        for(let i=0;i<18;i++) {
          const a=i*Math.PI/9+.1;
          rod([xx,hubY,(i%2?1:-1)*.024],[xx+Math.cos(a)*spokeR,hubY+Math.sin(a)*spokeR,0],.0028,'#b5b3aa',.0028,'metal',5);
        }
        rod([xx,hubY,-.067],[xx,hubY,.067],.021,gunmetal,.021,'metal');
      }
      for(const s of [-1,1]) {
        rod([aft[0],hubY,s*.057],[crank[0],crank[1],s*.046],.013,color);
        rod([aft[0],hubY,s*.057],seat,.013,color);
        rod([hub[0],hubY,s*.057],[.36,.71,s*.036],.014,color);
      }
      rod(crank,seat,pink?.035:.023,color);
      if(pink) line([head,[.21,.48,0],[.08,.35,0],crank],.044,color);
      else {rod(crank,head,.026,color);rod(seat,head,.022,color);}
      rod([.36,.71,0],head,.027,color); rod(head,steer,.016,road?silver:gunmetal);
      rod(seat,[-.25,.851,0],.014,gunmetal);
      ellipsoid(-.25,.855,0,.108,.024,.057,road?'#aa7145':gunmetal);
      rod([.35,.93,0],[.39,.95,0],.014,silver,.014,'metal');
      rod([.39,.95,-.21],[.39,.95,.21],.013,gunmetal);
      for(const s of [-1,1]) {
        rod([.39,.95,s*.145],[.39,.95,s*.234],.018,road?'#97694a':black);
        line([[.41,.94,s*.11],[.47,.83,s*.095],[.415,.72,s*.059]],.004,gunmetal);
      }
      torus(crank[0],crank[1],.054,.062,.007,silver);
      line([[aft[0],hubY+.034,.056],[crank[0],crank[1]+.061,.056],[crank[0]+.054,crank[1],.056],[crank[0],crank[1]-.061,.056],[aft[0],hubY-.026,.056],[aft[0]-.026,hubY,.056],[aft[0],hubY+.034,.056]],.004,gunmetal);
      for(const s of [-1,1]) {
        rod([crank[0],crank[1],s*.067],[crank[0]+s*.043,crank[1]+s*.085,s*.067],.01,gunmetal);
        box(crank[0]+s*.043,crank[1]+s*.085,s*.10,.072,.018,.074,gunmetal);
      }
      if(!road) {
        box(-.49,.019,0,.32,.028,.46,gunmetal);
        line([[-.54,.023,-.18],[-.53,.34,-.065],[-.49,.30,-.04]],.013,gunmetal);
      }
    }
    function bikeDisplay(p) {
      const {at,box,drum,torus}=p;
      ellipseTable(p,2.4,1.3,.76);
      at(0,.763,-.12,0,()=>bike(p,'road'));
      for(const x of [-.5,.49]) box(x,.775,-.12,.15,.027,.22,'#414545');
      const colors=['#82af83','#484948','#da8c99','#e6e4dd'];
      colors.forEach((c,i)=>bottle(p,.17+i*.16,.76,.35,c));
      for(let i=0;i<3;i++) {
        box(-.46+i*.15,.822,.31,.12,.12,.11,'#c29e6d',[0,.06*i,0]);
        drum(-.75+i*.13,.783,.22+(i%2)*.13,.051,.051,.045,['#9baade','#b5ccc2',ivory][i]);
      }
      box(-.1,.89,.14,.18,.25,.019,ivory,[-.07,0,0]);
      torus(-.1,.93,.152,.038,.005,'#62799a');
    }
    function shippingBox(p,x,y,z,w,h,d,c) {
      p.box(x,y+h/2,z,w,h,d,c);
      p.box(x,y+h+.001,z,w*.108,.003,d*.997,'#d5b785');
      p.box(x,y+h*.79,z+d*.502,w*.106,h*.42,.003,'#d5b785');
      p.box(x-w*.27,y+h*.38,z+d*.503,w*.16,h*.14,.004,'#ece5d7');
    }
    function cabinet(p) {
      const {box}=p;
      box(-.19,.393,0,1.09,.746,.696,'#ddd6c2');
      box(-.19,.765,0,1.13,.03,.74,'#ece3cf');
      for(const x of [-.72,.34]) {
        box(x,.402,.339,.05,.70,.04,'#c6b99c');
        box(x,.402,-.339,.05,.70,.04,'#c6b99c');
      }
      for(const y of [.07,.69]) box(-.19,y,.36,1.10,.044,.027,'#beae8e');
      shippingBox(p,.57,0,-.026,.35,.45,.52,'#c39d74');
      shippingBox(p,.57,.45,-.05,.30,.20,.40,'#bd9c79');
    }
    function spoolRack(p) {
      const {box,drum,rod}=p;
      for(const x of [-.55,.55]) for(const z of [-.18,.18]) {
        box(x,1.01,z,.026,1.972,.026,'#333636');
        box(x,.047,0,.031,.038,.53,gunmetal);
        drum(x,.025,z,.025,.025,.023,'#64686a',12,[0,0,Math.PI/2]);
      }
      const colors=['#d68b6f','#958269','#7aabb6','#d8ad73','#a486af','#d0cfbf','#6f9ca7','#cd9d94','#abc575','#779cb9','#536e9e'];
      const rnd=seeded(28);
      for(let row=0;row<6;row++) {
        const y=.105+row*.318;
        if(row===0||row===5){
          // Rotate the top labels with the boxes toward the picking side.
          const tilt=row===5?.34:0,turn=[tilt,0,0];
          const tray=(x,h,z,w,d,t,c)=>box(x,y+h*Math.cos(tilt)-z*Math.sin(tilt),
            z*Math.cos(tilt)+h*Math.sin(tilt),w,d,t,c,turn);
          tray(0,0,0,1.09,.021,.37,gunmetal);
          if(row===5)tray(0,.024,.18,1.09,.048,.013,gunmetal);
          for(let i=0;i<7;i++){
            const x=(i-3)*.149;
            tray(x,.126,0,.143,.222,.292,i%2?'#bb9465':'#c9a775');
            tray(x,.13,.147,.041,.134,.003,'#f2e5ca');
            tray(x,.13,.149,.024,.009,.002,gunmetal);
          }
          continue;
        }
        for(const z of [-.125,.118]) rod([-.55,y,z],[.55,y,z],.014,gunmetal,.014,'metal');
        for(let c=0;c<10;c++) {
          const x=-.465+c*.103,z=(rnd()-.5)*.022, rim=rnd()>.76?gunmetal:'#dedbd0', r=.100+rnd()*.009;
          drum(x,y+.115,z,r*.83,r*.83,.068,colors[Math.floor(rnd()*colors.length)],20,[0,0,Math.PI/2]);
          for(const side of [-1,1]) {
            drum(x+side*.039,y+.115,z,r,r,.008,rim,20,[0,0,Math.PI/2]);
            drum(x+side*.044,y+.115,z,.027,.027,.004,'#918c7e',12,[0,0,Math.PI/2]);
          }
        }
      }
    }
    function creature(p,kind) {
      const {drum,ellipsoid,rod,line,at}=p;
      drum(0,.012,0,.145,.15,.024,'#554235',7);
      drum(0,.027,0,.139,.139,.012,'#806655',9);
      const shade=kind==='mammoth'?'#87644c':kind==='gorilla'?'#3c3831':'#343432';
      const face=kind==='mammoth'?'#9c7759':kind==='gorilla'?'#796551':'#ece9dd';
      const pale='#eee5cf';
      if(kind==='panda') {
        ellipsoid(0,.16,-.016,.105,.135,.092,shade);
        ellipsoid(0,.238,.035,.124,.113,.105,'#efece0');
        for(const s of [-1,1]) {
          ellipsoid(s*.075,.326,.024,.039,.042,.031,shade,[0,0,-s*.33]);
          ellipsoid(s*.048,.247,.118,.038,.031,.015,shade,[.12,0,-s*.42]);
          ellipsoid(s*.046,.251,.129,.012,.011,.009,ivory);
          ellipsoid(s*.046,.251,.136,.005,.005,.004,black);
          ellipsoid(s*.061,.079,.029,.042,.057,.058,shade);
          for(let j=0;j<3;j++) ellipsoid(s*.060+(j-1)*.010,.046,.077,.004,.007,.009,pale);
        }
        ellipsoid(0,.211,.121,.047,.036,.035,'#e2dfd3');
        ellipsoid(0,.226,.153,.018,.012,.006,black);
      } else if(kind==='mammoth') {
        ellipsoid(0,.157,-.021,.105,.125,.105,shade);
        ellipsoid(0,.225,.039,.119,.106,.096,shade);
        for(const s of [-1,1]) {
          ellipsoid(s*.094,.23,.030,.035,.043,.021,face,[0,s*.35,s*.18]);
          ellipsoid(s*.102,.232,.051,.020,.029,.008,'#ba9779');
          ellipsoid(s*.043,.247,.121,.018,.015,.014,'#e7d8b8');
          ellipsoid(s*.044,.248,.131,.007,.009,.006,black);
          rod([s*.015,.278,.126],[s*.068,.266,.108],.013,shade,.005);
          ellipsoid(s*.055,.079,-.02,.032,.052,.039,face);
          // Taper and upturn each tusk using successive curved sections.
          const tusk=[[s*.064,.20,.107],[s*.094,.137,.152],[s*.113,.108,.178],[s*.131,.118,.194],[s*.132,.139,.19],[s*.121,.159,.171]];
          const radii=[.020,.016,.013,.009,.006,.0015];
          for(let i=0;i<tusk.length-1;i++) rod(tusk[i],tusk[i+1],radii[i],pale,radii[i+1]);
        }
        line([[0,.22,.123],[0,.18,.141],[.01,.133,.147],[.019,.112,.135]],.025,face);
      } else {
        ellipsoid(0,.171,-.018,.124,.132,.087,shade);
        ellipsoid(0,.242,.027,.092,.101,.088,shade);
        ellipsoid(0,.20,.092,.077,.051,.052,face);
        ellipsoid(0,.23,.115,.052,.027,.034,'#695a4e');
        for(const s of [-1,1]) {
          ellipsoid(s*.033,.262,.099,.019,.014,.01,'#cdbd9f');
          ellipsoid(s*.035,.261,.107,.008,.009,.005,black);
          rod([s*.005,.27,.120],[s*.068,.286,.09],.014,face,.012);
          ellipsoid(s*.099,.14,.008,.048,.091,.065,shade,[.24,0,s*.18]);
          ellipsoid(s*.088,.070,.040,.049,.034,.050,'#514a40');
          rod([s*.041,.186,.137],[s*.044,.173,.135],.006,pale,.002);
          ellipsoid(s*.029,.232,.145,.011,.005,.003,black);
        }
      }
      const rnd=seeded(kind==='panda'?15:kind==='gorilla'?13:4);
      // Short overlapping fur locks follow the crown and outer cheeks.
      for(let i=0;i<44;i++) {
        const a=rnd()*Math.PI*2,b=.18+rnd()*1.66;
        const dx=Math.sin(b)*Math.cos(a),dy=Math.cos(b),dz=Math.sin(b)*Math.sin(a);
        if(dz>.49 && dy<.65) continue;
        const rx=kind==='gorilla'?.089:.111,ry=kind==='gorilla'?.095:.103,rz=kind==='gorilla'?.078:.091;
        const x=dx*rx,y=.237+dy*ry,z=.034+dz*rz;
        const colors=kind==='panda'?['#dfddcf','#f6f3e9']:kind==='gorilla'?['#4d473d','#423d35']:['#74543f','#9b7656'];
        rod([x,y,z],[x+dx*.010,y+.016+rnd()*.013,z+dz*.01-.008],.009,colors[i%2],.0015,'matte',6);
      }
    }
    function campChair(p) {
      const {rod,patch}=p;
      const fabric='#65635a', trim='#50514d';
      const rim=[[-.285,.42,.245],[-.265,.68,-.244],[-.185,.733,-.269],[.185,.733,-.269],[.265,.68,-.244],[.285,.42,.245],[.183,.375,.264],[-.183,.375,.264]];
      const inner=rim.map(([x,y,z])=>[x*.64,.292+(y-.4)*.20,z*.63]);
      const vertices=[...rim,...inner,[0,.273,.02]],ids=[];
      for(let i=0;i<8;i++) {
        const j=(i+1)%8;
        ids.push(i,j,8+i,j,8+j,8+i,8+i,8+j,16);
        rod(rim[i],rim[j],.0075,trim);
      }
      patch(vertices,ids,fabric);
      for(const s of [-1,1]) {
        rod([s*.25,.019,.24],[s*.245,.627,-.225],.012,gunmetal,.014,'metal');
        rod([s*.235,.019,-.217],[s*.275,.42,.229],.012,gunmetal,.012,'metal');
        rod([s*.27,.40,.22],[-s*.21,.03,-.19],.010,gunmetal);
      }
    }
    function campTable(p) {
      const {box,rod,drum}=p;
      for(const s of [-1,1]) for(const t of [-1,1]) {
        box(s*.225,.17,t*.188,.025,.27,.025,'#b89f78');
        drum(s*.214,.035,t*.18,.027,.027,.022,gunmetal,12,[0,0,Math.PI/2]);
      }
      box(0,.297,0,.50,.025,.43,oak);
      for(const y of [.07,.13,.245]) {
        for(const s of [-1,1]) {box(0,y,s*.20,.48,.02,.017,'#bdac8d');box(s*.229,y,0,.019,.02,.41,'#bdac8d');}
      }
      for(const s of [-1,1]) for(let i=0;i<5;i++) {
        const x=-.214+i*.086;
        rod([x,.139,s*.20],[x+.074,.236,s*.20],.008,'#cdbb9c');
        rod([x,.236,s*.20],[x+.074,.139,s*.20],.008,'#cdbb9c');
      }
      cup(p,-.12,.31,.07); cup(p,.14,.31,-.08);
    }
    function curvedBench(p) {
      const {patch}=p;
      const verts=[],faces=[],top=[],topFaces=[];
      for(let i=0;i<=36;i++) {
        const a=(.11+i/36*.79)*Math.PI, x=Math.cos(a),z=Math.sin(a);
        verts.push([x*.98,.014,z*.98-.45],[x*.98,.43,z*.98-.45],[x*.47,.014,z*.47-.45],[x*.47,.43,z*.47-.45]);
        top.push([x*.98,.434,z*.98-.45],[x*.47,.434,z*.47-.45]);
        if(i<36) {
          const n=i*4,t=i*2;
          faces.push(n,n+1,n+4,n+1,n+5,n+4,n+2,n+6,n+3,n+3,n+6,n+7);
          topFaces.push(t,t+2,t+1,t+2,t+3,t+1);
        }
      }
      faces.push(0,2,1,1,2,3,144,145,146,145,147,146);
      patch(verts,faces,oak);patch(top,topFaces,'#e5cba2');
    }
    function robot(p){
      const {rod,box,ellipsoid}=p;
      for(const x of [-.43,.43]) {box(x,.045,0,.08,.09,.72,ivory);rod([x,.05,0],[x,1.83,0],.024,ivory);}
      rod([-.43,1.83,0],[.43,1.83,0],.03,ivory);rod([0,1.83,0],[0,1.46,0],.015,silver);
      box(0,1.22,0,.28,.36,.15,gunmetal);ellipsoid(0,1.51,0,.09,.10,.09,ivory);
      for(const s of [-1,1]){rod([s*.17,1.35,0],[s*.25,.93,.08],.035,black);
        rod([s*.09,1.05,0],[s*.11,.67,.06],.046,gunmetal);rod([s*.11,.67,.06],[s*.12,.32,0],.036,black);
        box(s*.12,.30,.055,.11,.06,.17,gunmetal);}
    }
    const factories={'robot-stand':robot,'tree-bench':tree,'bike-display':bikeDisplay,'bike-pink':p=>bike(p,'pink'),'bike-orange':p=>bike(p,'orange'),
      'maker-cabinet':cabinet,'spool-rack':spoolRack,
      'camp-table':campTable,'camp-chair':campChair,'lounge-bench':curvedBench,'work-table':p=>workTable(p,false),'work-round':p=>workTable(p,true),
      'sculpture-table':p=>ellipseTable(p,1.45,.85,.76),mammoth:p=>creature(p,'mammoth'),gorilla:p=>creature(p,'gorilla'),panda:p=>creature(p,'panda')};
    return type=>{
      if(!factories[type])return null;
      if(!templates.has(type)){const p=makeParts();factories[type](p);templates.set(type,p.finish(type));}
      return templates.get(type).clone();
    };
  }
  window.makeRoomItem=(T,type)=>{if(!libraries.has(T))libraries.set(T,buildLibrary(T));return libraries.get(T)(type);};
})();
