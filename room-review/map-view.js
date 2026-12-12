(() => {
  const ns='http://www.w3.org/2000/svg';
  function node(tag,attrs={},content=''){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);el.textContent=content;return el;}
  const sx=x=>340+x*23, sz=z=>267+z*23;
  const colors={'VIP 区':'#b4a199','演讲区':'#bac979','入口与休息区':'#bcd0cb','制作区':'#afb9ce','展示区':'#d1b998','共创与咖啡区':'#d9cbb6'};
  window.drawPlan=(photo,selected,onPhoto,onItem)=>{
    const svg=node('svg',{xmlns:ns,viewBox:'0 0 680 625',role:'group','aria-label':'入门右侧朝图右，入口在下方；编号圆点为估计拍摄位置'});
    const add=(tag,attrs,content)=>{const e=node(tag,attrs,content);svg.append(e);return e};
    add('rect',{width:680,height:625,fill:'#e8ece5'});
    add('rect',{x:sx(-12),y:sz(-10),width:552,height:460,fill:'#faf8f0',stroke:'#475b53','stroke-width':3});
    for(let i=-10;i<=10;i+=2)add('line',{x1:sx(i),x2:sx(i),y1:sz(-10),y2:sz(10),stroke:'#e6e7de'});
    for(let i=-8;i<10;i+=2)add('line',{y1:sz(i),y2:sz(i),x1:sx(-12),x2:sx(12),stroke:'#e6e7de'});
    for(const it of ROOM_ITEMS){
      const hanging=it.zone==='吊顶与挂画';
      if(hanging&&!document.querySelector('#ceiling').checked)continue;
      const g=add('g',{transform:'translate('+sx(it.x)+' '+sz(it.z)+') rotate('+(-it.rotation)+')',class:'pin'});
      g.append(node('title',{},it.name));const rect=node('rect',{x:-it.w*11.5,y:-it.d*11.5,width:it.w*23,height:it.d*23,rx:it.type.includes('bench')?12:2,fill:colors[it.zone],stroke:it.id===selected?'#b75428':'#7d887a','stroke-width':it.id===selected?3:1});if(it.outline){
        const polygon=node('polygon',{points:it.outline.map(([x,z])=>[x*23,z*23].join(',')).join(' '),fill:colors[it.zone],stroke:it.id===selected?'#b75428':'#5a655b','stroke-width':2});g.append(polygon);
      }else if(it.type==='workshop-table'){
        for(const [x,w,d,fill] of [[-.754,2.872,.94,'#dfbe94'],[.974,2.432,.92,'#c79b69']]){
          g.append(node('rect',{x:23*(x-w/2),y:-11.5*d,width:23*w,height:23*d,rx:11.5*d,fill,stroke:it.id===selected?'#b75428':'#7d887a'}));
        }
      }else if(it.type==='resin'){
        for(let i=0;i<5;i++){
          const points=[];
          for(const edge of [1,-1])for(let j=0;j<=30;j++){
            const t=edge===1?j/30:1-j/30;
            const a=counterAngle(i,t),r=23*(edge===1?counterRadius(t,i):.423);
            points.push([r*Math.sin(a),r*Math.cos(a)].join(','));
          }
          g.append(node('polygon',{points:points.join(' '),fill:'#d9b887',stroke:'#7d887a'}));
        }
      }else if(it.type==='v2sign'){
        const paint=it.id===selected?'#b75428':'#33464a';
        for(const side of [-1,1])g.append(node('rect',{x:side*31.74-9.55,y:-6.4,width:19.1,height:2.2,fill:paint}));
        g.append(node('rect',{x:-26.45,y:-36.1,width:52.9,height:9.2,fill:paint}));
        g.append(node('path',{d:'M-21 -51 H21',stroke:paint,'stroke-width':2}));
      }else if(it.type==='vip-screen'){
        g.append(node('polyline',{points:'-4,-25 4,-8 -4,8 4,25',fill:'none',stroke:'#59656b','stroke-width':3}));
      }else if(it.type==='booth-column'){
        g.append(node('circle',{cx:0,cy:0,r:9,fill:'#fffef5',stroke:'#77847e','stroke-width':2}));
      }else if(it.type==='lamp-body'){
        const [start,...curves]=it.shellOutline;
        const d='M'+start.join(' ')+curves.map(p=>' C'+p.join(' ')).join('')+' Z';
        g.append(node('path',{d,transform:'scale(23)','vector-effect':'non-scaling-stroke',fill:'#eedbb1','fill-opacity':.24,stroke:it.id===selected?'#b75428':'#a07b3e','stroke-width':1.7,'stroke-dasharray':'4 3','pointer-events':'stroke'}));
      }else if(it.type==='pendant'){
        g.append(node('circle',{r:15.64,fill:'none',stroke:it.id===selected?'#b75428':'#a07b3e','stroke-width':it.id===selected?3:1,'pointer-events':'stroke'}));
      }else if(hanging){
        g.append(node('line',{x1:-it.w*11.5,x2:it.w*11.5,y1:0,y2:0,stroke:({green:'#788830',blue:'#467cbb',orange:'#c26b3d',purple:'#976d9d'})[it.type]||'#8a7664','stroke-width':3,'stroke-dasharray':'7 3'}));
      }else if(['round','sample-round','sample-neon','resin','pot','beanbag'].includes(it.type)||it.id.startsWith('soft-'))g.append(node('ellipse',{rx:it.w*11.5,ry:it.d*11.5,fill:colors[it.zone],stroke:'#7d887a'}));
      else g.append(rect);
      if(it.type==='screens')g.append(node('polyline',{points:it.outline.slice(0,4).map(([x,z])=>[x*23,z*23].join(',')).join(' '),fill:'none',stroke:'#425061','stroke-width':4}));
      if(it.type==='seating')for(let i=0;i<6;i++)for(let j=0;j<5;j++)g.append(node('circle',{cx:(i-2.5)*22,cy:(j-2)*21,r:5,fill:(i+j)%2?'#e0c756':'#a7ae4c'}));
      if(it.type==='tree-bench')g.append(node('circle',{r:16,fill:'#7d9a70'}));
      g.addEventListener('click',()=>onItem(it.id));
    }
    for(const [x,z,label] of [[-9.5,-6.45,'VIP 区'],[6.8,-9.1,'舞台'],[-8,-4,'共创桌'],[-2.3,-9.35,'制作区'],[-10.2,6,'咖啡吧'],[-3.9,3.75,'自行车展台'],[1.25,-.15,'造物岛柜'],[6.1,2.5,'创作'],[7.85,4.25,'音乐'],[4.5,4,'发现'],[.5,-6.55,'打印区'],[6.2,6.55,'猫屋'],[11.12,9.02,'玻璃房'],[10.75,2.1,'电脑区'],[8.8,9.68,'软座平台']])add('text',{x:sx(x),y:sz(z),'text-anchor':'middle',fill:'#35453d','font-size':13,'font-family':'sans-serif','paint-order':'stroke',stroke:'#faf8f0','stroke-width':3,'pointer-events':'none'},label);
    add('line',{x1:sx(-1.2),x2:sx(1.2),y1:sz(10),y2:sz(10),stroke:'#f9f7ee','stroke-width':5});
    add('path',{d:'M313 497 H367',stroke:'#faf8f0','stroke-width':4});
    add('path',{d:'M313 497 v-27 M367 497 v-27',stroke:'#475b53','stroke-width':2});
    add('text',{x:340,y:sz(10)+24,'font-size':15,'text-anchor':'middle',fill:'#385545'},'↑ 临街入口');
    add('text',{x:340,y:sz(-10)-11,'font-size':14,'text-anchor':'middle',fill:'#52645b'},'后侧玻璃墙');
    function pin(x,y,p,active,detail){const g=add('g',{class:'pin'});g.append(node('title',{},p.id+' '+p.title));g.append(node(detail?'rect':'circle',detail?{x:x-9,y:y-9,width:18,height:18,rx:2,fill:active?'#a6481d':'#82664f'}:{cx:x,cy:y,r:active?12:9,fill:active?'#aa4a1d':'#315e50',stroke:'white','stroke-width':1}));
      g.append(node('text',{x,y:y+3.5,'text-anchor':'middle','font-family':'sans-serif','font-size':10,fill:'white'},p.id.slice(1)));g.onclick=()=>onPhoto(p.id);}
    const used=[];
    for(const p of [...ROOM_PHOTOS.filter(p=>p.id!==photo.id),photo]){
      const close=p.x===null, ox=sx(close?p.targetX:p.x), oy=sz(close?p.targetZ:p.z);
      let x=ox,y=oy;for(let k=1;k<=100&&used.some(([a,b])=>Math.hypot(x-a,y-b)<18);k++){const radius=5*Math.sqrt(k);x=ox+Math.cos(k*2.4)*radius;y=oy+Math.sin(k*2.4)*radius;}used.push([x,y]);
      if(Math.hypot(x-ox,y-oy)>3)add('line',{x1:x,y1:y,x2:ox,y2:oy,stroke:'#677e6e','stroke-width':1});
      if(p.id===photo.id&&!close){const tx=sx(p.targetX),ty=sz(p.targetZ);
        add('line',{x1:ox,y1:oy,x2:tx,y2:ty,stroke:'#b55624','stroke-width':2.6,'stroke-dasharray':'6 4'});
        add('circle',{cx:tx,cy:ty,r:6,fill:'none',stroke:'#b55624','stroke-width':3});}
      pin(x,y,p,p.id===photo.id,close);
    }
    add('text',{x:340,y:612,'text-anchor':'middle','font-size':14,fill:'#41574c'},'圆点 · 估计机位　 方点 · 特写主体　 虚线 · 看向的位置');
    document.querySelector('#plan').replaceChildren(svg);
  };
})();
