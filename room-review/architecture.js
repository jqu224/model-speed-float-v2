(() => {
  const {THREE:T} = RoomKit;
  const mat = (color,opts={}) => new T.MeshStandardMaterial({color,roughness:.88,...opts});
  const white=mat(0xf5f3eb), metal=mat(0x4b5356), wood=mat(0xc6a787);
  function box(group, x,y,z, w,h,d, material) {
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true;
    group.add(mesh);return mesh;
  }
  function printSurface(title, color, second) {
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=320;
    const c=canvas.getContext('2d');c.fillStyle=color;c.fillRect(0,0,640,320);
    c.fillStyle=second;c.font='bold 50px sans-serif';c.fillText(title,32,70);
    for(let j=0;j<2;j++) for(let i=0;i<6;i++){
      c.fillStyle=['#efeee1','#f1c87c','#a9b9c0','#f4f2e7','#c8c7a5','#90a89e'][(i+j*2)%6];
      c.fillRect(30+i*98,94+j*95,82,75);
      c.fillStyle='#425052';c.fillRect(38+i*98,104+j*95,30,4);
      c.fillRect(38+i*98,115+j*95,54,2);
    }
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    return mat(0xffffff,{map:tex});
  }
  window.makeArchitecturalItem=(type)=>{
    const g=new T.Group();
    if(type==='notice'){
      box(g,0,1.44,0,3.65,1.38,.11,wood);
      const f=new T.Mesh(new T.PlaneGeometry(3.48,1.23),printSurface('社区公告','#d6c6a5','#3c413f'));f.position.set(0,1.44,.059);g.add(f);
      for(let i=-3;i<=3;i++)box(g,i*.45,.18,.08,.35,.28,.27,mat(0xb7b5a4));
    }else if(type==='laser'){
      box(g,0,.44,0,2.45,.86,.90,mat(0xbcc2bd));
      for(let i=-1;i<=1;i++){box(g,i*.80,.43,.461,.78,.81,.015,mat(0xd2d2c7));box(g,i*.8+.28,.64,.482,.08,.025,.02,metal);}
      box(g,-.81,.94,.02,.58,.12,.60,white);box(g,-.81,1.04,.02,.53,.07,.50,metal);
      box(g,-.81,1.12,-.08,.50,.10,.39,white);box(g,-.8,1.2,-.13,.30,.13,.18,mat(0xbec2be));
    }else return null;
    return g;
  };
  window.makeArchitecture=()=>{
    const root=new T.Group(), highWalls=[];
    root.name='建筑外壳';
    box(root,0,-.22,0,24.45,.38,20.45,mat(0xbbbab0));
    box(root,0,-.043,0,24.2,.08,20.2,mat(0xe1ded0));
    const glass=mat(0xa8c8c7,{transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide,roughness:.42});
    const frame=mat(0x647575), trim=mat(0xc5c4b8), sideWall=mat(0xe5e3d9);
    let entry;
    function wall(side, x,z, rot, length, glazed){
      const base=new T.Group();base.position.set(x,0,z);base.rotation.y=rot;root.add(base);
      const tall=new T.Group();base.add(tall);highWalls.push({side,tall});
      const isEntry=side==='front';
      if(isEntry){
        const section=(length-2.6)/2;
        for(const s of [-1,1])box(base,s*(section/2+1.3),.1,0,section,.20,.13,trim);
      }else box(base,0,.10,0,length,.20,.13,trim);
      if(isEntry){
        entry=buildFrontage(T,tall,box);
      }else if(glazed){
        const bays=9;
        for(let i=0;i<bays;i++){
          const xx=-length/2+(i+.5)*length/bays;
          const pane=box(tall,xx,1.53,0,length/bays-.045,2.91,.028,glass);pane.castShadow=false;
        }
        for(let i=0;i<=bays;i++)box(tall,-length/2+i*length/bays,1.54,0,.055,3.08,.085,frame);
        box(tall,0,3.07,0,length,.065,.10,frame);
      } else {
        const height=side==='right'?3.08:2;
        box(tall,0,height/2,0,length,height,.16,sideWall);
        box(tall,0,height+.02,0,length,.055,.19,white);
        for(let i=1;i<8;i++)box(tall,-length/2+i*length/8,1.02,.09,.013,1.85,.008,trim);
      }
    }
    wall('back',0,-10,0,24,true);wall('front',0,10,0,24,true);
    wall('left',-12,0,Math.PI/2,20,false);wall('right',12,0,-Math.PI/2,20,false);
    const columnMat=mat(0xf1f0e9);
    for(const [x,z] of [[-4.35,1.55],[-2.9,-6.5],[3.06,-7.6],[3.65,8.65],[-5.5,8.7],[-9.6,-8.9]]){
      const height=(x===-4.35||x===-2.9)?4.44:3.48;
      const col=new T.Mesh(new T.CylinderGeometry(.36,.38,height,40),columnMat);col.position.set(x,height/2,z);col.castShadow=true;col.receiveShadow=true;root.add(col);
      const lip=new T.Mesh(new T.CylinderGeometry(.383,.383,.055,32),metal);lip.position.set(x,.028,z);root.add(lip);
    }
    return {root,highWalls,entry};
  };
})();
