// Use metres from the hall centre. +Z points to the entrance and +X to the right on entry.
// Both views share dimensions and camera locations estimated from photos.
(() => {
  const items = [];
  function add(id, type, name, zone, x, z, w, d, rotation, photos, note, y = 0) {
    items.push({ id, type, name, zone, x, z, w, d, rotation, photos: photos.split(' '), note, y });
  }
  const stage = '演讲区', lab = '制作区', gallery = '展示区', entry = '入口与休息区', work = '共创与咖啡区';
  add('stage','stage','木饰面舞台',stage,6.8,-8.65,6.6,2,0,'P01 P24 P27 P37','凹入的木框环绕主屏。侧面靠玻璃墙，可在 P37 看到舞台木框的进深。');
  add('stage-roll','paper-roll','即兴造趣 · 纸卷互动',stage,11.91,-6.15,.79,.16,-90,'P78 P80','圆凳区侧墙左侧，蓝色字牌下挂涂鸦纸卷。',.92);
  add('stage-links','resource-board','资源链接 · 找搭子',stage,11.91,-4.48,1.46,.06,-90,'P78 P80','纸卷右侧的金属公告板，展示项目招募、活动及合作伙伴。',.92);
  add('stools','seating','黄绿坐墩与地毯',stage,6.8,-4.95,6.5,5.2,0,'P80 P24 P01 P10','圆墩成排朝向舞台，绿地毯的外端呈圆弧。数量与间距按广角照片近似。');
  add('robot','robot-stand','悬挂式机器人展架',lab,2.45,-8.8,1,.7,-12,'P37 P27','黑色人形设备悬于白色移动架上，位于舞台侧翼的玻璃门旁。');
  add('printer-base','maker-cabinet','Xmachine 木箱底座',lab,-1.72,-6.52,1.5,.75,0,'P77 P02 P05 P09','木箱、垫板和纸箱集中在制作工位。');
  add('printer','xmachine','Xhorse 3D · Xmachine 桌面五轴加工中心',lab,-1.91,-6.52,.797,.614,0,'P77 P05 P02 P76','通过切削材料成形的五轴 CNC。按厂商标称 797 × 614 × 580 毫米建模，顶部展签和托盘另计。',.78);
  // From the stage facing the island, the entrance is on the left and rear windows on the right.
  const stationX=.28, stationZ=-5.59;
  function station(id,type,name,u,depth,w,d,refs,note,y=0,angle=90){
    add(id,type,name,lab,stationX+depth,stationZ-u,w,d,angle,refs,note,y);
    items.at(-1).station=true;
  }
  station('tower-table','workshop-table','纵向打印岛 · 高低台',0,0,4.38,.94,'P74 P75 P58 P43','选择单独查看可旋转整组设备。低台是拓竹双机，高台放独立干燥箱和立式设备。');
  station('tower-1','workshop-large','拓竹 H2C · 白色大机',-1.49,0,.65,.68,'P74 P58 P75','白色大机、黑色玻璃门、顶部透明供料舱。型号按近照和现场补充标注。',.77);
  station('tower-2','workshop-small','拓竹 H3 CP 3C · 暂标',-.58,0,.54,.58,'P74 P75 P28','深灰机身和顶置供料舱。铭牌不可辨，型号按口述暂标。',.77);
  station('filament','spool-rack','六层打印线圈架',.19,-.92,1.15,.53,'P75 P28 P74','从 P75 看，带轮架在双机左前方，长边垂直入口门线，顶底各一排小方盒，中间四排彩色线盘。',0,-90);
  station('ams-dryer','workshop-ams','拓竹 AMS 2 Pro · 独立干燥箱',.36,-.04,.44,.35,'P74 P75','高台靠近线圈架的一端，透明弧盖内有四个线盘。',1.06);
  for(const i of [0,1])station('xtool-'+(i+1),'workshop-tall','xTool 立式设备 '+(i+1),.985+i*.67,-.045,.55,.59,'P74 P21 P58','深色立式机身、观察窗和侧面通风格栅。两机间距与摆位按现场描述估算。',1.06);
  station('print-chairs','chairs','打印工作区座椅',-1.01,.853,1.8,.65,'P74 P58 P43','浅绿椅面向低台两台拓竹。');
  station('print-cabinet','laser','窗边设备柜与压烫机',3.38,-.55,2.45,.9,'P21 P58','后窗浅灰色柜体，白色压烫机位于横式设备旁。',0,0);
  station('laser','workshop-wide','xTool 横式桌面机',3.38,-.14,1.26,.76,'P21 P58','白色横向机身和深色透明顶盖，高度约为立式机的一半。',.87,0);
  add('tree','tree-bench','树池环形座椅',work,-2.55,-3.45,2.5,2.5,0,'P09 P18 P27 P36 P39','白色花池嵌在浅木色圆凳中央。P18 和 P36 将它与工位、自行车展台联系起来。');
  add('coffee','coffee-bar','One Shot 咖啡吧',work,-10.18,5.85,4.7,2.2,90,'P19 P22 P26 P07','柜台位于入口左侧临窗一端，面向大厅。');
  add('camp-table','camp-table','露营茶几',work,-7.35,7.05,.50,.48,5,'P22','折叠椅围着一只矮箱桌，柜台在后方。');
  for (const [n,x,z,rot] of [[1,-8.05,7.25,100],[2,-6.7,7.55,-120],[3,-7.25,6.35,5]]) add('camp-'+n,'camp-chair','折叠露营椅 '+n,work,x,z,.62,.68,rot,'P22 P19','座椅可单独选中。三把椅子的位置按围桌关系推定。');
  add('curved-seat','lounge-bench','临窗矮座',work,-5.6,7.3,2,1.3,-15,'P19 P26','浅木色弧形座椅位于咖啡吧与入口之间。');
  for(const [n,x,z,rot] of [[1,-8.8,2.15,0],[2,-6.7,-.15,-5],[3,-8.4,-2.55,0],[4,-5.61,-4.74,0]]){
    add('desk-'+n,'work-table','共创长桌 '+n,work,x,z,2.4,1.65,rot,'P18 P17 P07 P05','共创区配置木椅和笔记本电脑。');
  }
  const vip='VIP 区';
  add('desk-5','vip-table','VIP 拼接长桌',vip,-9.51,-6.48,2.96,.94,0,'P30 P05 P17','两张浅木桌拼接，黑色中柱和圆盘底座，桌上有桌牌、纸巾和小盆栽。');
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const number=i+1+(side===1?3:0);
    add('vip-chair-'+number,'vip-chair','VIP 深棕靠背椅 '+number,vip,-9.51+(i-1)*.96,-6.48+side*.75,.54,.56,side===1?0:180,'P30 P05',
      '深棕包覆座面、弧形靠背和细金属滑橇脚。长桌两侧各 3 把，共 6 把。');
  }
  add('vip-screen','vip-screen','VIP 活动金属折屏',vip,-7.68,-6.42,.5,2.45,0,'P30 P05 P17','三片带脚轮的窄框折屏沿桌端展开，半透明竖纹板上贴有现场海报。');
  add('vip-side','vip-side','VIP 侧挡板',vip,-9.93,-5.25,1.98,.09,0,'P30 P05','矮挡板沿靠共创工位的一侧布置，另一侧留出入口。');
  add('bulletin','notice','共创公告墙',work,-11.65,-5.9,3.65,.13,90,'P30 P18 P17','靠墙固定的大张海报和公告板，邻近长桌。');
  // Preserve the screen, side panels and chair rows relative to the joined desks.
  for(const i of items.filter(i=>i.zone===vip)){i.x+=.68;i.z-=.43}
  add('round-desk','sample-wing','霓虹柱左侧弧形工作桌',work,-5.22,-6.69,2.16,1.42,0,'P68 P17 P05','与样品台同高拼接，前缘向内收出就座位置。');
  add('bike-display','bike-display','白色单车展示桌',gallery,-4.35,2.7,2.4,1.3,4,'P23 P07 P26 P36','白色单车架在木色展桌上，桌边排列小件展品。');
  add('orange-bike','bike-orange','橙色自行车',gallery,-2.65,2.18,1.7,.55,85,'P36 P27 P23','与粉色车同在柱旁，橙色车架与细轮廓可辨。');
  add('pink-bike','bike-pink','粉色自行车',gallery,-2.38,.45,1.7,.55,64,'P36 P27 P23','粉色车独立落地，后部配篮筐。');
  add('sculpture-table','sculpture-table','动物雕件展示桌',gallery,-4.35,.45,1.45,.85,0,'P36 P66 P67 P04 P15 P13','P36 将动物雕件定位到自行车柱的另一侧。');
  for (const [id,name,dx,refs] of [['mammoth','猛犸雕件',-.43,'P04 P36'],['panda','熊猫雕件',0,'P15 P16 P36'],['gorilla','猩猩雕件',.43,'P13 P36']]) add(id,id,name,gallery,-4.35+dx,.45,.30,.30,0,refs,'桌面展品按近照重建外观，精确尺寸和间距待复核。',.76);
  // Bisect the square diagonally. Its altitude equals half the diagonal.
  const cabinetLength = 4;
  const halfDiagonal = cabinetLength / Math.SQRT2;
  const rear = -halfDiagonal / 2;
  add('kiosk','kiosk','AI Creator Hub 三角岛柜',gallery,1.25,-.05,
    2 * halfDiagonal,halfDiagonal,0,'P60 P43 P53 P27 P23 P42 P39',
    '正方形沿对角线切半，两条等长柜边呈 90°，斜边朝打印区开放。P60 可见发光顶，P53 可见开放面。');
  items.at(-1).outline = [[-halfDiagonal,rear],[halfDiagonal,rear],[0,-rear]];
  add('wood','maker','竹制创作展位',gallery,7.55,-.55,2.4,2.1,180,'P08 P10 P20','原木双面展墙、洞洞板和黄色地毯与深色岛柜分开建模。');
  add('pink-booth','music','粉色音乐展墙',gallery,7.55,1.60,2.4,2.1,0,'P20 P08','电吉他、唱片及黑白照片位于粉色转角墙。右缘露出的黄色地面支持它与原木展位相邻。');
  add('discovery','discovery','AI 发现展位',entry,5.33,3.35,2.5,2,-90,'P32 P33 P31','橙色地毯、白色资料墙和交互桌紧邻宠物展间。');
  add('pet-room','pet','宠物玻璃展间',entry,5.38,5.93,2.5,2.2,-90,'P33 P14 P06 P25','黑框玻璃围合的宠物展间，与后方的豆袋休息室是两个空间。');
  add('tree-cat','catTree','猫爬架',entry,5.69,5.45,.84,.65,-70,'P06 P25 P34 P40','多层爬架位于玻璃展间内。');
  add('cat','cat','橘猫',entry,5.69,5.45,.47,.38,-80,'P40 P34 P25 P06','按特写还原拍摄时的橘猫，位置为爬架上层的示意。',1.10);
  add('litter','litter','封闭式猫砂盆',entry,5.32,6.58,.48,.64,-85,'P06 P14 P33','白色罩式猫砂盆放在宠物展间靠边处。');
  add('cat-bed','catBed','条纹宠物窝',entry,4.95,5.35,.56,.46,-70,'P06 P14 P33','粉白条纹软窝在玻璃前，与猫爬架分开建模。');
  // Local depth becomes horizontal width after the -90° turn.
  add('glass-lounge','lounge','玻璃豆袋休息室',entry,11.125,7.55,3.8,1.45,-90,'P11 P14 P57 P29 P33',
    '窄边靠墙，长边朝向木平台。三个豆袋沿玻璃长边排开。');
  for(let i=0;i<3;i++)add('bean-'+(i+1),'beanbag','休息豆袋 '+(i+1),entry,
    11.16,6.39+i*1.16,.8,.8,-90+(i-1)*9,'P11 P14 P57','橙色地面上的独立豆袋，面向玻璃门。',.16);
  add('screens','screens','AI 灵感互动屏',entry,10.72,2.72,3.7,1.8,-90,'P29 P10 P24 P11','深灰色折面墙上有竖屏，下方配桌椅，紧邻玻璃休息室。');
  add('entrance-sign','v2sign','V2FUN 活动入口装置',entry,.05,5.9,3.9,2.75,0,'P35 P31 P38 P26 P41','双幅易拉宝之间为漫游落点。立体字和金属网向内移，为镜头留出空间。');
  add('entrance-map','entranceMap','入口导览牌与弧凳',entry,2.65,8.4,2.8,1.3,-40,'P12 P03 P14 P33','靠近临街圆柱的导览牌、活动海报和橙色弧形凳。');
  const ceiling='吊顶与挂画';
  const move=(id,x,z,rotation,refs)=>{
    const item=items.find(i=>i.id===id);
    Object.assign(item,{x,z,rotation});
    if(refs)item.photos=[...new Set([...refs.split(' '),...item.photos])];
    return item;
  };
  const row=move('wood',7.68,3.43,90,'P79 P50');row.note='猫屋组团背面的竹制展位。单独查看可同时看到两面洞洞板、高低台和打印机。';
  move('pink-booth',7.68,5.93,90,'P49');
  move('pet-room',5.38,5.93,-90,'P59 P49 P57');
  move('discovery',5.43,3.43,-90,'P56 P59');
  Object.assign(move('screens',10.65,2.1,-90,'P48'),{w:4.7,d:2.2,outline:[[-2.35,-.23],[-1.12,-.96],[.55,-.96],[2.35,-.14],[2.35,1.1],[-2.35,1.1]],note:'三段折墙对应 5 块竖屏。三台桌面电脑及座椅朝向各自墙面。'});
  move('coffee',-10.18,5.85,90,'P51 P64');
  move('entrance-map',2.55,8.4,-40,'P62 P55');
  // Rotate the entire four-bay exhibit with its contents, viewed from above.
  const bays=['wood','pink-booth','discovery','pet-room','tree-cat','cat','litter','cat-bed'];
  for(const item of items.filter(i=>bays.includes(i.id))){
    const dx=item.x-6.53, dz=item.z-4.68;
    item.x=6.15+(dx+dz)*Math.SQRT1_2;
    item.z=4.15+(dz-dx)*Math.SQRT1_2;
    item.rotation+=45;
  }
  // Mirror bamboo exhibit anchors along local X while keeping labels readable.
  const bayAngle=row.rotation*Math.PI/180;
  function booth(id,name,x,z,w,d,angle,y,note){
    add(id,id,name,gallery,row.x-x*Math.cos(bayAngle)+z*Math.sin(bayAngle),
      row.z+x*Math.sin(bayAngle)+z*Math.cos(bayAngle),w,d,angle,'P79 P50 P08',note,y);
  }
  const face=row.rotation-270;
  booth('wood-main','竹展位 · 主洞洞板',1.115,.04,1.62,.2,face,.74,'左侧说明牌、四层样品架和橙色挂袋。');
  booth('wood-side','竹展位 · 侧洞洞板',.02,-.955,1.83,.2,row.rotation,.74,'靠柱侧挂深色布袋，短托板陈列印样。');
  booth('wood-tables','竹展位 · 高低展桌与木肋灯',.46,.05,1.28,.56,face,0,'矮桌陈列拱形样品和木肋灯，高桌支撑设备。');
  booth('wood-printer','竹展位 · 立式打印机',.46,-.31,.36,.39,face,.82,'深色前门、浅色边框和顶部展签。型号待确认。');
  add('terrace','terrace','窗边软座平台',entry,8.6,7.75,3.6,4.2,0,'P14 P57 P62',
    '平台靠近临街玻璃，朝通道的一角斜切。软座围放在中间，边缘留作走道。');
  items.at(-1).outline=[[-1.8,.13],[.43,-2.1],[1.8,-2.1],[1.8,2.1],[-1.8,2.1]];
  const cushionCenter=[8.94,8.12];
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3+.17;
    add('soft-'+(i+1),'soft'+(i+1),'临窗软座 '+(i+1),entry,
      cushionCenter[0]+.91*Math.sin(a),cushionCenter[1]+1.04*Math.cos(a),.82,.78,
      a*180/Math.PI+180,'P62 P57 P14','六个软座在木平台中央围放，坐垫间距按照片估算。',.16);
  }
  add('door-table','round','入口左侧接待圆桌',entry,-2.8,8.92,1.65,1.65,0,'P45 P26 P03','浅色圆桌上放着材料、立牌和饮料，桌边有高脚椅。');
  add('door-pot','pot','入口右柱后盆栽',entry,3.53,9.52,.72,.72,0,'P55 P62 P12','白盆绿植位于窗与白柱之间。');
  // Mirror the wooden booth along X. Offset the outer panel corner by the column radius.
  const yaw=row.rotation-90, rad=yaw*Math.PI/180;
  const sin=Math.sin(rad),cos=Math.cos(rad);
  const pillarX=row.x-.96*cos-(row.w/2+.39)*sin;
  const pillarZ=row.z+.96*sin-(row.w/2+.39)*cos;
  const around=(x,z)=>[pillarX+x*cos+z*sin,pillarZ-x*sin+z*cos];
  add('booth-column','booth-column','四格展位背柱',lab,pillarX,pillarZ,.78,.78,0,'P50 P63 P10 P56','柱面与竹色背板的自由端相切。');
  add('resin','resin','环柱弧形工作台',lab,pillarX,pillarZ,2.92,2.92,yaw,'P63 P10 P56 P50','桌面收口沿竹色背板，三段弧面朝外。');
  add('resin-printer','resin-printer','橙罩 3D 打印机',lab,...around(-1.02,.06),.44,.44,yaw-65,'P63 P56 P10','橙色透明罩、金属边框和顶部样品说明牌。',.795);
  // Tuck the seats under the table, with the central pair following the curved shoulders.
  for(const [i,degrees] of [90,158,202,270].entries()){
    const angle=degrees*Math.PI/180,r=i===0||i===3?1.47:1.345;
    add('booth-chair-'+i,'mint-seat','环柱薄荷绿椅 '+(i+1),lab,...around(r*Math.sin(angle),r*Math.cos(angle)),.43,.43,yaw+degrees,'P50 P10 P63','薄荷绿椅面向白柱，座面前沿收在弧桌下方。');
  }
  add('fold','fold','舞台侧边资料桌',stage,2.19,-6.85,1.45,.68,0,'P61 P24','白色支架桌上摆放活动资料。');
  add('peg','peg','共创墙洞洞板',work,-11.79,-.58,5.15,.16,90,'P44 P47 P52 P18','两组多孔木板用于固定海报和展示物件。');
  // P54 and P46 show three lamps joined by a continuous shell around an open column cutout.
  // Both views share cubic curves in local XZ. Circular control points use 0.5523 times the radius.
  const shellOutline=[
    [.66,0],
    [.66,-.447,1.023,-.81,1.47,-.81],
    [1.917,-.81,2.28,-.447,2.28,0],
    [2.28,.447,1.917,.81,1.47,.81],
    [1.02,.81,.81,1.02,.81,1.47],
    [.81,1.917,.447,2.28,0,2.28],
    [-.447,2.28,-.81,1.917,-.81,1.47],
    [-.81,1.02,-1.02,.81,-1.47,.81],
    [-1.917,.81,-2.28,.447,-2.28,0],
    [-2.28,-.447,-1.917,-.81,-1.47,-.81],
    [-1.023,-.81,-.66,-.447,-.66,0],
    [-.66,.365,-.365,.66,0,.66],
    [.365,.66,.66,.365,.66,0]
  ];
  const arms=[0,90,-90];
  for(const [key,title,cx,cz,offset,refs] of [
    ['bike','骑行区',-4.35,1.55,0,'P54 P46 P47 P07'],
    ['maker','制作区',-2.9,-6.5,0,'P02 P05 P17']
  ]){
    add('collar-'+key,'lamp-body',title+'三联吊灯总成',ceiling,cx,cz,4.6,3.13,offset,refs,
      '三盏灯由连续金属外壳直接相连。白柱位于开放缺口中，单独查看可检查整组灯的底面。',3.47);
    Object.assign(items.at(-1),{shellOutline,lights:arms.map((_,i)=>'pendant-'+key+'-'+(i+1))});
    for(const [i,bearing] of arms.entries()){
      const angle=(offset+bearing)*Math.PI/180;
      add('pendant-'+key+'-'+(i+1),'pendant',title+'吊灯发光面 '+(i+1),ceiling,
        cx+1.47*Math.sin(angle),cz+1.47*Math.cos(angle),1.36,1.36,offset+bearing,refs,
        '独立暖光圆盘和吊索，嵌在三联吊灯的同一块金属外壳中。',3.47);
    }
  }
  const bar='One Shot 酒吧';
  add('shelf','shelf','三层酒柜与酒瓶',bar,-10.88,5.46,2.7,.42,90,'P64 P51 P19','酒柜位于吧台背墙。三层搁板、瓶肩、瓶颈和标签按特写重建，瓶数按可见密度估算。');
  add('ac','ac','落地空调',bar,-10.74,2.81,.87,.56,90,'P64 P51 P44','空调紧靠酒柜右侧，正面分为上下两段格栅与中间控制面板。');
  add('mario','mario','空调顶马里奥摆件',bar,-10.74,2.81,.44,.37,90,'P64 P51 P44','红帽、蓝背带裤的摆件立在空调顶面。',1.94);
  add('speaker-window','speaker','窗边三灯音箱',bar,-7.41,8.32,.36,.36,-32,'P22 P19 P65','露营桌椅靠窗的一侧，三灯木箱由细金属脚支撑。');
  add('speaker-wall','speaker','共创区三灯音箱',work,-11.24,-3.48,.36,.36,57,'P65 P44 P52','共创区木饰面旁的第二只音箱，相邻两面各有三盏圆灯。');
  const miniatures=[['lobster','红色龙虾'],['snapping','棘甲鳄龟'],['chameleon','七彩变色龙'],['tortoise','花纹陆龟']];
  for(const [index,[id,title]] of miniatures.entries()){
    add(id,id,title+'雕件',gallery,-4.35+(index-1.5)*.136,.701,.128,.128,0,'P66 P67 P36',
      '自行车柱旁展示桌前排第 '+(index+1)+' 件，保留深色底座和木台，按近照重建。',.76);
  }
  for(const [id,title,x,z,w,rot,refs] of [['green','绿色斜吊牌',-2.8,2.97,10.4,21,'P46 P54 P39'],['blue','蓝色 1÷1 吊牌',3.94,-1.35,8.7,50,'P43 P53 P27'],['orange','微醺由自己定义',-7.55,-3.55,6.25,80,'P44 P52 P18'],['purple','紫色展区吊牌',pillarX+.72,pillarZ+2.2,5.5,90,'P50 P56 P10']])add(id,id,title,ceiling,x,z,w,.05,rot,refs,'悬挂方向和高度按多张广角照片估计，牌面文字按可辨部分及现场补充重绘。',3.87);
  for(const [i,x,z,refs] of [[0,-8.8,2.45,'P44 P47'],[1,-8.8,.25,'P44 P52'],[2,-7.87,-5.9,'P05 P17'],[3,-5.72,-6.2,'P05 P17']])add('canvas'+i,'canvas'+i,['绿色','蓝色','粉色','红色'][i]+'悬挂画布',ceiling,x,z,.81,.04,i<2?87:0,refs,'竖向 4:3 图文画布，图案按照片简化。',3.14);
  // Local axes follow the two perpendicular edges in details.js. +Z faces visitors.
  const hub=items.find(i=>i.id==='kiosk');
  hub.photos.unshift('P73','P71','P69','P70','P72');
  for(const [id,name,side,u,w,refs,note] of [
    ['bambu','开放式拓竹打印机',0,-.99,.53,'P72 P73','双立柱、移动喷头、顶部料架和右前触屏。'],
    ['blocks','街区白模与沿街商铺',0,-.34,.64,'P70 P73','灰色路网、白模建筑、红窗商铺和行道树。'],
    ['castle','烟囱机械城堡',0,.21,.41,'P70 P73','铜色多层建筑、齿轮、烟囱与白色烟团。'],
    ['temple','绿瓦殿堂',0,.69,.46,'P70','翘角屋顶和朱红立柱，下面为深色台阶。'],
    ['river','滨水高楼沙盘',0,1.2,.49,'P70','弯曲水道与深色高层塔楼，临近转角。'],
    ['studio','笔记本与说明牌',1,-.91,.64,'P70 P73','屏幕朝向柜内，桌面设说明牌和鼠标。'],
    ['turbine','剖面涡轮发动机',1,-.19,.62,'P71 P69','白色外框和轮毂，剖面露出多级深色叶片。'],
    ['radio','棕色复古收音机',1,.41,.40,'P71','棕色箱体、织物网罩、金色控制面板和旋钮。'],
    ['tank','智能鱼缸',1,1.06,.71,'P69 P71','玻璃缸体、黑框、右侧过滤仓和水下气泡。']
  ]){
    const a=side?45:-45,rad=a*Math.PI/180;
    add('hub-'+id,'sample-'+id,name,gallery,hub.x+(side?1:-1)*halfDiagonal/2+u*Math.cos(rad)-.30*Math.sin(rad),
      hub.z-u*Math.sin(rad)-.30*Math.cos(rad),w,.44,a,refs,note,1.025);
  }
  const tx=-3.36,tz=-5.59;
  add('print-neon','sample-neon','模速空间 · 1/1 House 霓虹网柱',lab,-2.9,-6.5,.85,.85,-14,'P76 P77 P68 P02 P18','白柱外包方格金属网。蓝色霓虹字下方为模速空间及 Shanghai Foundation Model Innovation Center。',1.24);
  add('print-round','sample-round','霓虹柱连续样品台',lab,tx,tz,2.04,2.2,0,'P68 P02 P18','沿柱面内切，左侧无缝接工作桌，右后方紧邻设备底座。');
  // Both views use the same world-space P68 edges and seam.
  const seam=-4.20,back=-7.00,front=-5.97;
  function trace(id,curves){
    const item=items.find(i=>i.id===id);
    const points=[[seam,back]];
    for(const [ax,az,bx,bz,x,z] of curves){
      const [px,pz]=points.at(-1);
      for(let j=1;j<=20;j++){
        const t=j/20,u=1-t;
        points.push([u**3*px+3*u*u*t*ax+3*u*t*t*bx+t**3*x,u**3*pz+3*u*u*t*az+3*u*t*t*bz+t**3*z]);
      }
    }
    item.outline=points.map(([x,z])=>[x-item.x,z-item.z]);
  }
  trace('round-desk',[
    [-4.77,-7,-5.13,-7.46,-5.88,-7.16],
    [-6.55,-6.89,-6.40,-6.08,-5.78,-6.08],
    [-5.15,-6.08,-4.66,-6.31,seam,front]
  ]);
  const radius=.388,q=radius*.552285;
  trace('print-round',[
    [-3.67,-7,-2.9-radius,-7.06,-2.9-radius,-6.5],
    [-2.9-radius,-6.5+q,-2.9-q,-6.5+radius,-2.9,-6.5+radius],
    [-2.37,-6.5+radius,-2.33,-5.67,-2.47,-5.32],
    [-2.68,-4.69,-3.65,-4.59,-4.02,-5.06],
    [-4.28,-5.39,-3.90,-5.75,seam,front]
  ]);
  for(const [key,name,x,z,w,d] of [
    ['rose','红金团扇与木架',.27,.08,.27,.18],['indigo','蓝白团扇与黑架',.55,.03,.26,.18],
    ['vases','螺旋花器与蓝色收纳篮',-.02,.0,.53,.27],['mech','白色机甲模型',.21,-.35,.25,.22],
    ['jet','红色飞机 · 垂直起飞载具',.51,-.265,.29,.24],['toys','彩色小动物摆件',-.23,-.38,.51,.34],
    ['fruit','香蕉与饮料罐',-.48,.30,.27,.25],['pots','九宫格多肉盆栽',-.05,.56,.23,.23],
    ['cakes','花形糕点提篮',.24,.48,.24,.22],['sweets','粉色甜点托盘',-.30,.49,.19,.19],
    ['minis','微缩食物与小杯',-.54,-.02,.23,.32],['shell','波纹贝壳摆件',-.04,.285,.22,.18]
  ]) add('print-'+key,'sample-'+key,name,lab,tx+x,tz+z,w,d,0,'P68 P18 P02','霓虹柱前的木台样品，按近照估算比例与间距。',.78);
  for(const key of ['print-mech','print-jet'])items.find(i=>i.id===key).photos.unshift('P81');
  items.find(i=>i.id==='print-jet').note='白色机甲旁的红色飞机，机身与灰色展示架独立。第五关可登机起飞。';
  add('floor-spools','sample-spools','落地线盘和开箱耗材',lab,-1.83,-7.45,.94,.76,0,'P05 P02 P68','白色线盘、深色卷料和包装箱位于柱旁地面。');
  add('floor-proofs','sample-proofs','地面纸箱上的白色试样',lab,-1.86,-8.26,.59,.41,-9,'P05 P68','照片只能辨认白色包裹，三件白色试样的轮廓和数量为占位推测。');
  window.ROOM_ITEMS=items;
})();
