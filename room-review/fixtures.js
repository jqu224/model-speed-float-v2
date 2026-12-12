// Local Y is height. All accessory origins sit on their support surface.
window.makePhotoFixture = (g,it,h) => {
  const {T,box,cylinder,oval,rod,group,tube,panel,label,part,geometry}=h;
  const ivory='#f3ede2', metal='#979794', ink='#292725';
  const warm=new T.MeshBasicMaterial({color:0xffe5b5});
  const orb=(x,y,z,w,height,d,paint)=>oval(g,x,y,z,w,height,d,paint);
  function lathe(parent,key,profile,paint,x,y,z){
    const shape=geometry(key,()=>new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),32));
    return part(parent,shape,paint,x,y,z);
  }
  if(it.type==='speaker'){
    box(g,0,1.49,0,.34,.62,.34,'#a67958');
    for(const s of [-1,1])for(const t of [-1,1]){
      rod(g,[s*.134,.018,t*.134],[s*.134,1.19,t*.134],.008,metal);
      cylinder(g,s*.134,.009,t*.134,.029,.018,.029,ink);
    }
    for(let face=0;face<2;face++){
      const side=group(g);side.rotation.y=face*Math.PI/2;
      for(let i=0;i<3;i++){
        const y=1.29+i*.20;
        box(side,0,y,.171,.337,.197,.006,'#ae805f');
        cylinder(side,0,y,.176,.149,.012,.149,'#80573f',36).rotation.x=Math.PI/2;
        oval(side,0,y,.185,.134,.134,.024,warm);
      }
    }
    return true;
  }
  if(it.type==='shelf'){
    box(g,0,1.23,-.175,2.7,2.46,.07,'#645354');
    for(let i=0;i<18;i++)box(g,(i-8.5)*.148,1.57,-.134,.144,1.73,.016,'#7d6b6b');
    for(const x of [-1.24,1.24])rod(g,[x,.94,0],[x,2.49,0],.014,ink);
    const pigments=['#3c5239','#8b4326','#84792c','#20446a','#8f2630','#39422d','#be7d30','#a7b9a9','#39585a'];
    const glass=pigments.map(color=>new T.MeshStandardMaterial({color,roughness:.21,metalness:.1}));
    const profile=[[0,0],[.042,0],[.047,.012],[.047,.18],[.043,.203],[.022,.226],[.016,.24],[.016,.301],[0,.301]];
    for(let i=0;i<3;i++){
      const row=group(g,0,1.095+i*.425,0);row.name='酒架第 '+(i+1)+' 层';
      box(row,0,0,0,2.7,.037,.33,'#44403f');box(row,0,.011,.17,2.68,.012,.018,warm);
      const count=[21,23,19][i];
      for(let j=0;j<count;j++){
        const n=j+23*i,neck=n%4===0?.98:1.13;
        const b=group(row,(j-(count-1)/2)*2.46/(count-1),.019,.015+.028*Math.sin(n*9));
        b.name='酒瓶 '+(j+1);b.scale.y=.78+(n*7%10)*.046;b.scale.x=b.scale.z=n%4===0?.85:1;
        const paint=glass[(n*7+i)%glass.length];
        lathe(b,'bottle-profile',profile,paint,0,0,0);
        cylinder(b,0,.3,0,.038,.037*neck,.038,['#282829','#d4b56a','#742e25'][n%3],14);
        const paper=[ivory,'#daba79','#253847','#d9d4bc','#b85436'][n%5];
        cylinder(b,0,.112,0,.095,.083+(n%3)*.014,.095,paper,20);
        box(b,0,.118,.048,.051,.009,.002,n%5===2?ivory:ink);
        box(b,0,.095,.048,.037,.004,.002,n%5===2?ivory:ink);
      }
    }
    return true;
  }
  if(it.type==='ac'){
    box(g,0,.97,0,.87,1.94,.55,'#ccc9bd');
    for(const [y,height] of [[.581,1.08],[1.661,.515]]){
      box(g,0,y,.279,.823,height,.022,'#282828');
      for(let i=0;i<24;i++)box(g,(i-11.5)*.034,y,.299,.007,height,.028,'#bdb9ae');
    }
    box(g,0,1.265,.287,.827,.282,.027,'#494543');
    box(g,0,1.209,.306,.81,.135,.029,'#bcb8ae');
    box(g,0,1.27,.33,.18,.12,.025,'#3d4142');
    box(g,0,1.274,.346,.1,.027,.008,'#a4c6b8');
    for(const x of [-.28,.26])box(g,x,1.26,.34,.14,.17,.007,ivory);
    return true;
  }
  if(it.type==='mario'){
    const red='#c32d24',blue='#294890',skin='#ebb387',hair='#512c1d',black='#271f1b';
    orb(0,.216,0,.282,.252,.192,red);
    orb(0,.159,.014,.28,.186,.207,blue);
    for(const s of [-1,1]){
      orb(s*.074,.096,.01,.12,.128,.137,blue);
      orb(s*.083,.043,.043,.148,.088,.203,'#75432a');
      orb(s*.136,.216,.009,.092,.151,.106,red).rotation.z=s*.35;
      orb(s*.156,.156,.046,.104,.112,.119,ivory);
      orb(s*.121,.169,.094,.05,.056,.047,ivory);
      box(g,s*.067,.259,.087,.045,.128,.028,blue).rotation.z=s*.15;
      orb(s*.066,.249,.108,.037,.037,.016,'#f5bb35');
    }
    orb(0,.40,-.033,.335,.294,.26,hair);
    orb(0,.397,.027,.331,.292,.282,skin);
    for(const s of [-1,1]){
      orb(s*.166,.39,.012,.075,.092,.072,skin);
      orb(s*.159,.395,.049,.034,.05,.012,'#c48462');
      orb(s*.131,.414,.093,.043,.087,.039,hair);
      orb(s*.057,.426,.154,.054,.078,.026,ivory);
      orb(s*.056,.424,.169,.033,.055,.012,'#34546c');
      orb(s*.054,.421,.177,.019,.036,.01,black);
      orb(s*.05,.435,.183,.009,.012,.006,ivory);
      orb(s*.062,.473,.142,.078,.022,.028,hair).rotation.z=-s*.18;
      for(let j=0;j<3;j++)orb(s*(.024+j*.029),.351+j*.008,.163-j*.01,.065,.051,.045,black);
    }
    orb(0,.387,.183,.117,.098,.102,skin);
    orb(0,.52,-.007,.379,.193,.34,red);
    orb(0,.489,.122,.367,.047,.207,red);
    orb(0,.55,.149,.104,.094,.026,ivory);
    const mark=[[-.038,.527],[-.028,.575],[0,.547],[.028,.575],[.038,.527]];
    for(let i=1;i<mark.length;i++)rod(g,[...mark[i-1],.163],[...mark[i],.163],.007,red);
    return true;
  }
  if(!['lobster','snapping','chameleon','tortoise'].includes(it.type))return false;
  // Use a ten-unit modelling grid for small sculpture details.
  g.scale.setScalar(.01);
  box(g,0,.51,0,12.8,1.02,12.8,'#2a211f');
  box(g,0,1.56,0,11.9,1.1,11.9,'#684831');
  box(g,0,2.19,0,11.4,.23,11.4,'#886040');
  box(g,0,1.53,5.98,7.85,.74,.08,'#cca666');
  const eye=(x,y,z)=>{orb(x,y,z,.59,.59,.59,ink);orb(x-.08,y+.13,z+.24,.14,.14,.14,ivory);};
  if(it.type==='lobster'){
    const red='#b62f24',coral='#df583c';
    for(let j=0;j<6;j++)orb(.75+j*.49,4.19-j*.11,-2.99+j*.75,2.9+j*.18,2.42,1.7,j%2?red:'#96251c');
    orb(-.82,5.1,1.1,5.6,4.2,4.7,red);
    for(const s of [-1,1]){
      eye(-1+s*1.31,6.37,2.65);
      for(let j=0;j<4;j++)tube(g,[[.1,4.28,1-j],[s*2.78,3.67,1.85-j],[s*3.55,2.36,1-j]],.18,coral);
      tube(g,[[s*1.95,4.7,1.1],[s*3.57,4.14,2.9],[s*3.69,5.26,3.52]],.4,red);
      orb(s*3.67,5.51,3.54,1.96,2.13,1.49,coral);
      for(const t of [-1,1])tube(g,[[s*3.68+t*.53,5.93,3.7],[s*3.68+t*.65,6.76,3.83],[s*3.68+t*.36,7.16,3.92]],.21,red);
      tube(g,[[-1+s*.5,6.5,2.42],[-1.1+s*1.4,8,2.8],[s*2.88,9.34,1],[s*3.5,9.5,-2.2]],.107,coral);
    }
  }else if(it.type==='chameleon'){
    tube(g,[[0,2.21,0],[-.86,3.72,-.2],[.62,5.75,-.29],[2.54,7.33,-.9]],.94,'#8f7251');
    tube(g,[[2.3,7.47,-.8],[3.92,7.02,-1],[4.08,5.65,-.56],[3.2,5.2,-.44],[2.89,5.9,-.42]],.45,'#cb6338');
    orb(.44,8.02,-.33,5.79,3.91,3.98,'#438b92');
    for(let i=0;i<3;i++)orb(.48+i*1.09,8.09,-.27,.54,3.91-i*.38,3.97-i*.3,i===1?'#e2b841':'#c85e37');
    orb(-1.72,8.38,1.02,4.45,3.76,3.46,'#ce5a38');
    orb(-2.02,8.07,2.39,3.15,.71,.86,'#6d2a20');
    for(const s of [-1,1]){orb(-1.78+s*1.35,9.03,2.02,1.52,1.58,1.44,'#e0954f');eye(-1.85+s*1.35,9.05,2.69);}
    tube(g,[[-2.6,8.04,2.68],[-3.66,8.12,3.11],[-4.7,8.65,3.42]],.135,'#ef9569');
    for(const x of [-.42,2.09])tube(g,[[x,7.97,.55],[x+.82,6.69,1.39],[x-.32,6.38,.35]],.35,'#d86a3d');
  }else{
    const spiky=it.type==='snapping',skin=spiky?'#b59866':'#d8b375';
    orb(0,4.51,-.36,7.95,4.45,8.34,'#513b2b');
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const x=2.4*i,z=2.42*j-.4,y=6.4-.61*(i*i+j*j);
      const scute=orb(x,y,z,2.92,1.87,3.29,spiky?'#795938':'#9c542f');scute.rotation.z=-i*.44;scute.rotation.x=j*.41;
      if(spiky)part(g,new T.ConeGeometry(1.17,1.8,5),'#6b5036',x,y+1.04,z);
      else orb(x,y+.74,z,1.54,.44,1.69,'#d4964f');
    }
    for(const s of [-1,1])for(const t of [-1,1]){
      orb(s*3.14,3.19,t*2.33,2.36,1.73,2.2,skin);
      for(let j=-1;j<=1;j++)orb(s*3.42+j*.39,2.75,t*2.33+.88,.34,.45,.86,'#ede0ba');
    }
    orb(0,4.27,3.57,3.67,2.9,3.55,skin);
    for(const s of [-1,1])eye(s*1.12,4.72,4.63);
    orb(0,3.8,5.17,2.17,spiky?1.2:.18,.36,'#56352a');
    if(spiky)orb(0,3.26,5.01,1.96,.4,.71,skin);
  }
  return true;
};
