/* 道館內部：答題本身就是場景裡的動作。跟小鎮共用同一個 renderer。
   用法：const g=createGym({renderer,canvas,data,dark,onPick}); g.open(v); g.show(場景描述); g.close(); g.inset(上,下); g.party()
   場景描述 kind：
     path  認識自己 {i,n,done[],type:'duel'|'wall'|'text',opts[],on[],fill,key}   門、翻面牆、水晶
     ring  逛科系   {items:[{k,cat,name,rate,got}],cur}                          旋轉展示台
     shelf 前五／作品 {items:[{k,cat,name,ok}],cur}                              展示架
     cairn 目標     {goals:[{id,t,n,ok}],cur}                                    疊石頭：做完一件落下一塊，只回應、不用操作
     steps 六志願   {items:[{cat,name,ok,over}],cur}                             六階高台
   點到東西時呼叫 onPick(種類, 值)，資料由頁面更新後再 show 一次。 */
import {Scene,PerspectiveCamera,Color,Fog,HemisphereLight,DirectionalLight,Group,Mesh,Vector2,Vector3,Raycaster,Plane,Shape,PlaneGeometry,BoxGeometry,CylinderGeometry,ConeGeometry,SphereGeometry,TorusGeometry,IcosahedronGeometry,OctahedronGeometry,CapsuleGeometry,LatheGeometry,ExtrudeGeometry,ShapeGeometry,MeshStandardMaterial,MeshBasicMaterial,CanvasTexture,SRGBColorSpace,DoubleSide} from './three.js';

const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const CAT={動畫:'#f0a04b',遊戲:'#5a8fd8',視覺:'#e2655f',產品:'#4fae72',工藝:'#b98a5e',空間:'#8d68c9'};

export function createGym({renderer,canvas,data,dark=false,onPick=()=>{},font='Cubic, CubicAll, "Noto Sans TC", sans-serif'}){
  const camera=new PerspectiveCamera(46,1,.1,200),ray=new Raycaster(),mats=new Map();
  const mat=(c,o={})=>{const k=c+JSON.stringify(o);if(!mats.has(k))mats.set(k,new MeshStandardMaterial({color:c,roughness:.8,flatShading:true,...o}));return mats.get(k)};
  const add=(p,g,m,x=0,y=0,z=0,s=true)=>{const a=new Mesh(g,m);a.position.set(x,y,z);a.castShadow=s;a.receiveShadow=true;p.add(a);return a};
  const grp=(p,x=0,y=0,z=0)=>{const g=new Group();g.position.set(x,y,z);p.add(g);return g};
  const gold=mat('#e2bd6b',{metalness:.35,roughness:.4}),INK='#3d3b36',CREAM='#fffaf2';

  /* 文字：依寬度自動斷行，字放不下就縮小 */
  const tex=new Map();
  const text=(t,bg,fg,w,h)=>{const k=[t,bg,fg,w,h].join('|');if(tex.has(k))return tex.get(k);const R=150,c=document.createElement('canvas');c.width=w*R;c.height=h*R;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,c.width,c.height);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';
    let size=h*R*.46,L=[];for(;size>14;size*=.92){x.font=`${size}px ${font}`;L=[''];for(const ch of t){const cur=L[L.length-1];if(ch===' '&&cur)L.push('');else if(x.measureText(cur+ch).width>c.width*.88&&!'，。、？！'.includes(ch))L.push(ch);else L[L.length-1]=cur+ch}if(L.length*size*1.22<c.height*.88&&!(L.length>1&&L[L.length-1].length<2&&size>h*R*.2))break}
    L.forEach((l,i)=>x.fillText(l,c.width/2,c.height/2+(i-(L.length-1)/2)*size*1.22+size*.04));const m=new CanvasTexture(c);m.colorSpace=SRGBColorSpace;m.anisotropy=4;const o=new MeshBasicMaterial({map:m});tex.set(k,o);return o};
  const sign=(p,t,w,h,x,y,z,bg=CREAM,fg=INK)=>{const g=grp(p,x,y,z);add(g,new BoxGeometry(w+.14,h+.14,.12),gold);const l=add(g,new PlaneGeometry(w,h),text(t,bg,fg,w,h),0,0,.07,false);l.receiveShadow=false;return g};

  /* 人物：身體、帽子、手腳，走路時手腳擺動 */
  const figure=(shirt,hat,s=1)=>{const g=new Group(),b=grp(g),skin=mat('#f0c3a0',{flatShading:false}),leg=[],arm=[];
    for(const k of[-1,1]){const l=grp(b,k*.14,.62,0);add(l,new CapsuleGeometry(.1,.36,4,8),mat('#4d5a70'),0,-.28,0);add(l,new BoxGeometry(.2,.12,.32),mat('#ffffff'),0,-.55,.05);leg.push(l);
      const a=grp(b,k*.33,1.16,0);add(a,new CapsuleGeometry(.075,.34,4,8),mat(shirt),0,-.2,0);add(a,new SphereGeometry(.09,8,6),skin,0,-.44,0);a.rotation.z=k*.16;arm.push(a)}
    add(b,new CapsuleGeometry(.26,.3,4,10),mat(shirt),0,.92,0);const h=grp(b,0,1.55,0);add(h,new SphereGeometry(.31,16,12),skin);add(h,new SphereGeometry(.345,16,8,0,Math.PI*2,0,Math.PI/2),mat(hat,{flatShading:false}),0,.05,-.02);const v=add(h,new CylinderGeometry(.3,.3,.05,12,1,false,-Math.PI/2,Math.PI),mat(hat),0,.07,.16);v.scale.z=1.1;
    for(const k of[-1,1])add(h,new SphereGeometry(.036,8,6),mat('#33231b'),k*.11,-.03,.295,false);g.scale.setScalar(s);g.userData={b,leg,arm,ph:0,hop:0};return g};
  const walk=(f,sp,dt)=>{const u=f.userData;u.ph+=sp*dt*3.2;const a=Math.sin(u.ph)*clamp(sp/3,0,.75);u.leg[0].rotation.x=a;u.leg[1].rotation.x=-a;u.arm[0].rotation.x=u.hop>0?-2.7:-a;u.arm[1].rotation.x=u.hop>0?-2.7:a;u.hop=Math.max(0,u.hop-dt);u.b.position.y=u.hop>0?Math.abs(Math.sin(u.hop*7))*.45:Math.abs(Math.sin(u.ph))*.05*clamp(sp,0,1)};

  /* 六類科系各有一個小模型 */
  const model=c=>{const g=new Group(),m=mat(CAT[c]||'#b9a79a'),w=mat('#fffaf2'),d=mat('#5b4438');
    if(c==='動畫'){add(g,new BoxGeometry(1.3,.8,.16),d,0,.45,0);for(let i=0;i<4;i++)add(g,new BoxGeometry(.2,.17,.18),i%2?w:m,-.48+i*.32,.93,0);const t=grp(g,-.6,1.06,0);t.rotation.z=.3;add(t,new BoxGeometry(1.3,.17,.16),m,.62,.04,0)}
    else if(c==='遊戲'){add(g,new BoxGeometry(1.1,.6,.28),m,0,.62,0);for(const k of[-1,1])add(g,new SphereGeometry(.34,12,8),m,k*.55,.52,0);add(g,new BoxGeometry(.32,.1,.08),w,-.4,.66,.3);add(g,new BoxGeometry(.1,.32,.08),w,-.4,.66,.3);add(g,new SphereGeometry(.08,8,6),mat('#ffd35c'),.34,.58,.32);add(g,new SphereGeometry(.08,8,6),mat('#e2655f'),.52,.74,.3)}
    else if(c==='視覺'){const p=add(g,new CylinderGeometry(.68,.68,.12,20),w,0,.7,0);p.rotation.x=Math.PI/2-.2;['#e2655f','#ffd35c','#4fae72','#5a8fd8'].forEach((q,i)=>add(g,new SphereGeometry(.13,10,8),mat(q),Math.cos(i*1.05+.5)*.42,.72+Math.sin(i*1.05+.5)*.4,.1));const b=grp(g,.5,.5,.24);b.rotation.z=-.5;add(b,new CylinderGeometry(.045,.045,.9,8),d);add(b,new ConeGeometry(.09,.24,8),m,0,.55,0)}
    else if(c==='產品'){add(g,new CylinderGeometry(.36,.42,.1,16),d,0,.05,0);const a=add(g,new CylinderGeometry(.045,.045,.8,8),gold,-.14,.42,0);a.rotation.z=.4;const b=add(g,new CylinderGeometry(.045,.045,.7,8),gold,-.05,1,0);b.rotation.z=-.8;const h=add(g,new ConeGeometry(.34,.42,14,1,true),mat(CAT[c],{side:DoubleSide}),.3,1.12,0);h.rotation.z=.5;add(g,new SphereGeometry(.13,10,8),mat('#fff3c9',{emissive:'#ffd97a',emissiveIntensity:.8}),.26,1.02,0)}
    else if(c==='工藝'){add(g,new LatheGeometry([[.001,0],[.3,0],[.5,.35],[.46,.7],[.2,1],[.2,1.12],[.32,1.24]].map(p=>new Vector2(...p)),18),mat(CAT[c],{side:DoubleSide,flatShading:false}));for(const y of[.45,.6])add(g,new TorusGeometry(.5-(y-.45)*.12,.03,6,24).rotateX(Math.PI/2),gold,0,y,0)}
    else if(c==='空間'){add(g,new BoxGeometry(1,.7,.8),w,0,.35,0);const r=add(g,new ConeGeometry(.88,.55,4),m,0,.97,0);r.rotation.y=Math.PI/4;add(g,new BoxGeometry(.24,.42,.05),d,0,.21,.41);for(const k of[-1,1])add(g,new BoxGeometry(.18,.18,.05),gold,k*.32,.42,.41)}
    else{const t=add(g,new OctahedronGeometry(.45,0),mat('#d6cfbd',{transparent:true,opacity:.55}),0,.7,0,false);t.name='empty'}return g};

  /* 會自己追上目標的物件：位置、轉向、大小 */
  const live=new Set(),move=(o,t)=>{const u=o.userData;u.t={...(u.t||{}),...t};live.add(o);return o};
  const chase=dt=>{for(const o of live){const t=o.userData.t,k=1-Math.exp(-dt*(t.k||7));if(t.p)for(const a of['x','y','z'])if(a in t.p)o.position[a]=lerp(o.position[a],t.p[a],k);if('ry'in t)o.rotation.y=t.free?lerp(o.rotation.y,t.ry,k):o.rotation.y+angle(t.ry-o.rotation.y)*k;if('s'in t)o.scale.setScalar(Math.max(.001,lerp(o.scale.x,t.s,k)))}};

  let R=null,v='',raf=0,last=0,on=false,still=false,top=0,bot=0,time=0,cam=null;
  const pickable=(o,type,val)=>{o.userData.pick=[type,val];return o};

  /* 房間：地板、圓弧牆、柱子、旗子，深處掛著這座道館的徽章 */
  const room=name=>{const[a,b]=data[name].colors,scene=new Scene(),bg=dark?'#4a3a4a':{explore:'#f6f1e6',prepare:'#f2eee5',decide:'#f5efe8'}[name];scene.background=new Color(bg);scene.fog=new Fog(bg,26,75);
    scene.add(new HemisphereLight('#ffffff',dark?'#6a5566':'#dcd9cf',dark?1.5:2));const sun=new DirectionalLight('#ffffff',dark?1.7:2);sun.position.set(6,14,9);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:45});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;scene.add(sun,sun.target);
    const me=figure('#fffaf2','#f2b84b');me.position.set(0,0,2);scene.add(me);const boss=figure(name==='prepare'?'#fffaf2':a,name==='prepare'?'#3d4256':b,1.12);scene.add(boss);
    return{name,a,b,scene,sun,me,boss,to:new Vector3(0,0,2),face:Math.PI,cam:{p:[0,1.5,0],w:7,h:5,up:.3},kids:null,key:'',tick:null}};
  const wall=(r,z,rad=17)=>{const g=grp(r.kids,0,0,z),m=mat(dark?'#6a5566':'#fff8ee'),n=11;for(let i=0;i<n;i++){const t=(i/(n-1)-.5)*Math.PI*1.05,x=Math.sin(t)*rad,q=-Math.cos(t)*rad,c=grp(g,x,0,q);c.rotation.y=-t;add(c,new BoxGeometry(5.6,9,.4),m,0,4.5,0);add(c,new BoxGeometry(5.6,.9,.5),mat(i%2?r.a:r.b),0,.45,.05);add(c,new CylinderGeometry(.35,.42,9,8),mat(dark?'#8a7486':'#e3d9c4'),2.7,4.5,.3);
      if(i%2===0){const s=new Shape();s.moveTo(-.9,0);s.lineTo(.9,0);s.lineTo(.9,-3);s.lineTo(0,-3.8);s.lineTo(-.9,-3);s.closePath();add(c,new ShapeGeometry(s),mat(i%4?r.b:r.a,{side:DoubleSide}),0,7.8,.35)}}return g};
  const badge=(r,x,y,z,s=1)=>{const{rim,facets}=data[r.name].gem,g=grp(r.kids,x,y,z),k=.075*s,sh=(p,q=1)=>{const o=new Shape();p.forEach(([a,b],i)=>o[i?'lineTo':'moveTo']((a-32)*k*q,(32-b)*k*q));o.closePath();return o},up=new Plane(new Vector3(0,-1,0),0),dn=new Plane(new Vector3(0,1,0),0),gm=new MeshStandardMaterial({color:'#e8c573',metalness:.4,roughness:.35,clippingPlanes:[up],side:DoubleSide}),sm=new MeshStandardMaterial({color:'#dcd4c3',emissive:'#dcd4c3',emissiveIntensity:.25,clippingPlanes:[dn],side:DoubleSide});
    for(const p of rim){const e=new ExtrudeGeometry(sh(p,1.07),{depth:.5*s,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:1}).translate(0,0,-.25*s);add(g,e,gm);add(g,e,sm)}
    for(const[p,c]of facets){const m=new MeshBasicMaterial({color:c,clippingPlanes:[up],side:DoubleSide}),q=new ShapeGeometry(sh(p));add(g,q,m,0,0,.33*s,false);add(g,q,m,0,0,-.33*s,false)}
    r.badge={g,up,dn,y,s,show:-1};return g};
  const floor=(r,rad,z=0)=>{add(r.kids,new CylinderGeometry(rad,rad,.4,48),mat(dark?'#85707c':'#e4dfd2'),0,-.21,z);add(r.kids,new CylinderGeometry(rad*.72,rad*.72,.02,48),mat(dark?'#917c86':'#efebe0'),0,.0,z,false)};
  const clear=r=>{if(r.kids){r.scene.remove(r.kids);r.kids.traverse(o=>{o.geometry?.dispose();live.delete(o)})}r.kids=new Group();r.scene.add(r.kids);r.badge=null;r.tick=null};

  const kinds={
    /* 認識自己：一題一塊踏腳石 */
    path:{key:d=>'path'+d.n,build(r,d){const SP=8;r.SP=SP;add(r.kids,new BoxGeometry(17,.4,SP*d.n+26),mat(dark?'#85707c':'#e4dfd2'),0,-.21,-SP*(d.n-1)/2);r.stones=[];
        for(let i=0;i<d.n;i++){const g=grp(r.kids,0,0,-i*SP);add(g,new CylinderGeometry(1.25,1.4,.22,28),mat(dark?'#a893a0':'#fff6ea'),0,.08,0);const t=add(g,new CylinderGeometry(1,1,.1,28),new MeshStandardMaterial({color:'#d9d1bf',roughness:.6}),0,.17,0);r.stones.push(t);
          for(const s of[-1,1]){add(r.kids,new CylinderGeometry(.42,.5,6,10),mat(dark?'#8a7486':'#fff8ee'),s*7,3,-i*SP-SP/2);add(r.kids,new TorusGeometry(.5,.1,8,20).rotateX(Math.PI/2),mat(s<0?r.a:r.b),s*7,5.6,-i*SP-SP/2);add(r.kids,new BoxGeometry(.4,2.2,SP),mat(s<0?r.a:r.b),s*8.4,1.1,-i*SP)}
          if(i%2===0)add(r.kids,new BoxGeometry(17,.5,.6),mat(dark?'#8a7486':'#fff8ee'),0,7.6,-i*SP-SP/2)}
        wall(r,-SP*(d.n-1)+6,17);badge(r,0,4.6,-SP*(d.n-1)-9,1.5);r.ch=null;r.chKey=''},
      show(r,d,fresh){const z=-d.i*r.SP;r.stones.forEach((s,i)=>{const c=d.done[i]?(i%2?r.b:r.a):'#d9d1bf';s.material.color.set(c);s.material.emissive.set(d.done[i]?c:'#000000');s.material.emissiveIntensity=.25});
        if(r.chKey!==d.key){r.chKey=d.key;if(r.ch){const o=r.ch;o.g.traverse(q=>{q.userData.pick=null});move(o.g,{s:.001,k:9});setTimeout(()=>{r.kids.remove(o.g);live.delete(o.g)},500)}
          const g=grp(r.kids,0,0,z);g.scale.setScalar(.001);move(g,{s:1,k:6});r.ch={g,type:d.type,it:[]};
          if(d.type==='duel')for(const k of[0,1]){const s=k?1:-1,q=grp(g,s*1.85,0,-3.4),c=k?r.b:r.a;pickable(q,'opt',k);add(q,new BoxGeometry(.3,3.5,.5),mat(c),-1.35,1.75,0);add(q,new BoxGeometry(.3,3.5,.5),mat(c),1.35,1.75,0);add(q,new BoxGeometry(3.2,.35,.6),gold,0,3.6,0);const h=grp(q,-1.2,0,0);add(h,new BoxGeometry(2.4,3.4,.16),mat(c),1.2,1.72,0);add(h,new BoxGeometry(1.9,.9,.2),mat('#fff8ee'),1.2,.75,0);add(h,new SphereGeometry(.11,10,8),gold,2.1,1.55,.16);const l=add(h,new PlaneGeometry(2.1,1.4),text(d.opts[k],CREAM,INK,2.1,1.4),1.2,2.42,.1,false);l.receiveShadow=false;add(q,new PlaneGeometry(2.4,3.4),new MeshBasicMaterial({color:'#fff3c9'}),0,1.72,-.2,false);r.ch.it.push({q,h})}
          else if(d.type==='wall'){const n=d.opts.length,rows=Math.ceil(n/2),H=.95;d.opts.forEach((o,k)=>{const w=k===n-1&&n%2?0:(k%2?1:-1)*1.6,q=grp(g,w,(rows-1-(k>>1))*H+1.75,-3.2);pickable(q,'opt',k);const c=k%2?r.b:r.a,m=mat(c),side=mat('#d9ccb0');const x=new Mesh(new BoxGeometry(3,.8,.42),[side,side,side,side,text(o.replace(' ','\u00a0'),CREAM,INK,3,.8),text(o.replace(' ','\u00a0'),c,'#ffffff',3,.8)]);x.castShadow=true;q.add(x);r.ch.it.push({q})});r.ch.rows=rows}
          else{const b=grp(g,0,0,-2.8);pickable(b,'focus',0);add(b,new CylinderGeometry(.75,1,.9,8),mat(dark?'#a893a0':'#fff6ea'),0,.45,0);add(b,new CylinderGeometry(.85,.85,.12,8),gold,0,.95,0);const c=d.i%2?r.b:r.a,x=add(b,new OctahedronGeometry(.85,0),new MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.25,roughness:.25,flatShading:true}),0,2.1,0);x.scale.setScalar(.2);r.ch.x=x}
          r.boss.position.set(d.type==='text'?1.9:0,0,z-(d.type==='text'?3.4:5.6));if(d.type!=='text')r.boss.position.x=d.type==='duel'?0:3.9}
        const C=r.ch;C.on=d.on;let stand=[0,z+(C.type==='wall'?.9:.1)],any=d.on.some(Boolean);
        if(C.type==='duel')C.it.forEach((o,k)=>{move(o.h,{ry:d.on[k]?-1.9:0,k:5});if(d.on[k])stand=[(k?1:-1)*1.85,z-2]});
        else if(C.type==='wall')C.it.forEach((o,k)=>move(o.q,{ry:d.on[k]?Math.PI:0,free:1,k:8,p:{z:d.on[k]?-3:-3.2}}));else C.x.userData.s=d.fill?.35+.65*clamp(d.fill/45,0,1):.2;
        r.to.set(stand[0],.2,stand[1]);r.face=Math.PI;
        const h=C.type==='wall'?C.rows*.95+1.6:C.type==='duel'?4:3.6;r.cam=C.type==='text'?{p:[.5,1.5,z-1.8],w:4.6,h:3.7,up:.2,yaw:-.28}:{p:[0,h/2,z-3],w:C.type==='wall'?6.7:7,h:h+.3,up:.14,yaw:0};
        r.tick=(dt)=>{if(C.x){const s=C.x.userData.s;C.x.scale.setScalar(lerp(C.x.scale.x,s,1-Math.exp(-dt*6)));C.x.rotation.y+=dt*(.5+s);C.x.position.y=2.05+(still?0:Math.sin(time*2)*.08)}};
        if(!fresh&&any&&!r.any)r.boss.userData.hop=.9;r.any=any}},

    /* 逛科系：展示台圍成一圈，轉到面前的就是現在這個系 */
    ring:{key:d=>'ring'+d.items.map(x=>x.k).join(),build(r,d){const n=d.items.length;r.rad=Math.max(4.6,n*2.75/(Math.PI*2));floor(r,r.rad+6);wall(r,2,r.rad+9);badge(r,0,4.4,0,1.2);r.ring=grp(r.kids);r.pods=d.items.map((x,i)=>{const t=i/n*Math.PI*2,g=grp(r.ring,Math.sin(t)*r.rad,0,Math.cos(t)*r.rad);g.rotation.y=t;pickable(g,'item',x.k);add(g,new CylinderGeometry(.85,1,.75,8),mat(dark?'#a893a0':'#fff6ea'),0,.37,0);add(g,new CylinderGeometry(.93,.93,.1,8),mat(CAT[x.cat]),0,.78,0);const m=model(x.cat);m.position.y=.84;g.add(m);const halo=add(g,new TorusGeometry(1.02,.07,8,32).rotateX(Math.PI/2),gold,0,.84,0);halo.scale.setScalar(.001);const s=sign(g,x.name,2,.62,0,.36,1.02);return{g,m,halo,t,s}});
        r.stars=[...Array(5)].map((_,i)=>{const a=(i-2)*.3,s=add(r.kids,new OctahedronGeometry(.17,0),new MeshStandardMaterial({color:'#d9d1bf',roughness:.4,flatShading:true}),Math.sin(a)*2.1,1.05+Math.cos(a)*1.9,r.rad);return s});r.turn=null},
      show(r,d,fresh){const i=Math.max(0,d.items.findIndex(x=>x.k===d.cur)),p=r.pods[i];r.i=i;r.items=d.items;let a=-p.t;if(r.turn!=null)a=r.turn+angle(a-r.turn);r.turn=a;move(r.ring,{ry:a,free:1,k:5});
        d.items.forEach((x,k)=>{const q=r.pods[k];if(!fresh&&x.got&&!q.got){r.me.userData.hop=1;burst(r,[0,2.2,r.rad],[CAT[x.cat],'#e8c573','#ffffff'],50);q.spin=9}q.got=x.got;move(q.halo,{s:x.got?1:.001});move(q.m,{s:k===i?1.15:.8})});
        r.stars.forEach((s,k)=>{const y=k<(+d.items[i].rate||0);s.material.color.set(y?'#ffc94a':'#d9d1bf');s.material.emissive.set(y?'#ffb020':'#000000');s.material.emissiveIntensity=.5;move(s,{s:y?1.25:1})});
        r.to.set(-1.75,0,r.rad+.9);r.face=Math.PI*.72;r.boss.position.set(1.75,0,r.rad+1);r.cam={p:[0,1.55,r.rad],w:4.7,h:3.5,up:.18,yaw:0};
        r.tick=dt=>r.pods.forEach((q,k)=>{q.spin=lerp(q.spin||0,k===r.i&&!still?.5:0,1-Math.exp(-dt*1.6));if(k===r.i)q.m.rotation.y+=q.spin*dt;else q.m.rotation.y=lerp(q.m.rotation.y,0,1-Math.exp(-dt*3))})}},

    /* 展示架：前五名的系，或兩件作品 */
    shelf:{key:d=>'shelf'+d.items.map(x=>x.k+x.name).join(),build(r,d){floor(r,10);wall(r,3,12);badge(r,0,6.4,-6,1.1);const n=d.items.length;r.sh=d.items.map((x,i)=>{const back=n>3&&i>2,X=n<3?(i-.5)*3:back?(i-3.5)*2.7:(i-1)*2.45,g=grp(r.kids,X,0,back?-2.2:0),h=back?2.3:.9;pickable(g,'shelf',i);add(g,new BoxGeometry(1.9,h,1.5),mat(dark?'#a893a0':'#fff6ea'),0,h/2,0);add(g,new BoxGeometry(2,.12,1.6),mat(i%2?r.b:r.a),0,h+.02,0);const m=model(x.cat);m.position.y=h+.1;g.add(m);if(x.name)sign(g,x.name,1.8,.56,0,h-.4,.78);const lamp=add(g,new SphereGeometry(.13,10,8),new MeshStandardMaterial({color:'#d9d1bf'}),.78,h+.2,.6);return{g,m,lamp,X,z:back?-2.2:0,h}})},
      show(r,d,fresh){d.items.forEach((x,i)=>{const q=r.sh[i];q.lamp.material.color.set(x.ok?'#ffc94a':'#d9d1bf');q.lamp.material.emissive.set(x.ok?'#ffb020':'#000');if(x.ok&&!q.ok&&!fresh)burst(r,[q.X,q.h+1.2,q.z],[r.a,r.b,'#e8c573'],24);q.ok=x.ok;move(q.m,{s:i===d.cur?1.12:.78})});const q=r.sh[d.cur]||r.sh[0];r.to.set(d.items.length>3?-3.6:-2.9,0,1.3);r.face=Math.PI;r.boss.position.set(d.items.length>3?3.7:3,0,1);
        const five=d.items.length>3;r.cam={p:[0,five?1.9:1.2,0],w:five?8.4:7,h:five?4.6:3.2,up:.2,yaw:0};r.tick=dt=>r.sh.forEach((s,i)=>{if(i===d.cur&&!still)s.m.rotation.y+=dt*.6;else s.m.rotation.y=lerp(s.m.rotation.y,0,.1)})}},

    /* 疊石頭：目前的目標在正中間，其他目標小小地排在後面。鏡頭不跟著內容動 */
    cairn:{key:d=>'cairn'+d.goals.map(x=>x.id+x.t).join('|'),build(r,d){floor(r,10);wall(r,3,12);badge(r,0,5.9,-6.5,1);add(r.kids,new BoxGeometry(9.5,1.5,2.2),mat(dark?'#a893a0':'#fff6ea'),0,.75,-4);add(r.kids,new BoxGeometry(9.6,.1,2.3),gold,0,1.52,-4);
        r.cs=d.goals.map(x=>{const g=grp(r.kids);if(x.id)pickable(g,'goal',x.id);add(g,new CylinderGeometry(1.25,1.4,.3,28),mat(dark?'#a893a0':'#fff6ea'),0,.15,0);add(g,new CylinderGeometry(1.28,1.28,.07,28),gold,0,.31,0);if(x.t)sign(g,x.t.length>13?x.t.slice(0,12)+'…':x.t,2.5,.5,0,.3,1.45);
          const lamp=grp(g);add(lamp,new SphereGeometry(.24,14,10),mat('#fff3c9',{emissive:'#ffd97a',emissiveIntensity:.9,flatShading:false}),0,.26,0);add(lamp,new TorusGeometry(.27,.05,8,20).rotateX(Math.PI/2),gold,0,.08,0);lamp.scale.setScalar(.001);return{g,lamp,st:[],id:x.id}})},
      show(r,d,fresh){const m=d.goals.filter(x=>x.id&&x.id!==d.cur).length;let j=0;d.goals.forEach((x,i)=>{const q=r.cs[i],cur=x.id===d.cur,sz=cur?1:x.id?.55:.001,gap=Math.min(2,7.5/Math.max(1,m)),at=cur||!x.id?{x:0,y:0,z:0}:{x:(j++-(m-1)/2)*gap+(m===1?2.1:0),y:1.57,z:-4};if(fresh){q.g.position.set(at.x,at.y,at.z);q.g.scale.setScalar(sz)}move(q.g,{p:at,s:sz,k:5});
          /* 石頭越多就越薄，整疊永遠放得進畫面 */
          const H=Math.min(.46,3/Math.max(1,x.n)),R0=k=>1-.45*Math.min(1,k/7);
          while(q.st.length<x.n){const k=q.st.length,s=new Mesh(new IcosahedronGeometry(1,2),mat(k%2?'#f7f4ec':'#3d4256',{roughness:.55,flatShading:false}));s.castShadow=s.receiveShadow=true;const b=grp(q.g,Math.sin(k*2.4)*.09,fresh?.34:4.6,Math.cos(k*1.7)*.07);b.rotation.y=k*1.3;b.add(s);q.st.push(b);if(!fresh&&cur){r.me.userData.hop=.7}}
          while(q.st.length>x.n){const b=q.st.pop();live.delete(b);q.g.remove(b)}
          q.st.forEach((b,k)=>{b.children[0].scale.set(R0(k),H*.56,R0(k)*.86);const y=.34+H*(k+.5);if(fresh)b.position.y=y;move(b,{p:{y},k:9})});
          const y=.36+H*x.n;if(fresh)q.lamp.position.y=y;move(q.lamp,{p:{y},s:x.ok?1:.001,k:6});if(x.ok&&!q.ok&&!fresh&&cur){burst(r,[0,y+.5,.3],['#ffffff','#3d4256','#e8c573'],60);r.boss.userData.hop=1.4}q.ok=x.ok});
        r.to.set(-2.05,0,.75);r.face=Math.PI*.78;r.boss.position.set(2.05,0,.2);r.cam={p:[0,1.95,0],w:5.4,h:4.3,up:.16,yaw:0};r.tick=null}},

    /* 六階高台：最高那階是第一志願。可以拖到別階，也可以點了再改 */
    steps:{key:()=>'steps',build(r){floor(r,11);wall(r,0,14);badge(r,0,7.4,-7,1.2);r.st=[];for(let i=1;i<=6;i++){const y=(6-i)*.86+.8,x=(i%2?-1:1)*1.35,z=-(6-i)*1.05,g=grp(r.kids,x,0,z);pickable(g,'step',i);add(g,new BoxGeometry(2.6,y,1.7),mat(dark?'#a893a0':'#fff6ea'),0,y/2,0);add(g,new BoxGeometry(2.7,.14,1.8),mat(i%2?r.a:r.b),0,y,0);sign(g,String(i),.46,.6,-.96,y-.4,.87,i===1?'#ffd98a':CREAM);const hold=grp(r.kids,x-.15,y+.08,z);pickable(hold,'step',i);r.st.push({g,hold,x,y,z,k:'',lab:null})}},
      show(r,d,fresh){d.items.forEach((x,j)=>{const q=r.st[j],k=x.cat+x.name;if(q.k!==k||fresh){q.hold.clear();q.k=k;const m=model(x.cat);m.scale.setScalar(.72);q.hold.add(m);q.m=m;if(q.lab)q.g.remove(q.lab);q.lab=x.name?sign(q.g,x.name,1.8,.6,.32,q.y-.4,.87):null;if(!fresh&&x.name){q.hold.position.y=q.y+1.4}}
          if(x.ok&&!q.ok&&!fresh)burst(r,[q.x,q.y+1,q.z],[r.a,r.b,'#e8c573'],26);q.ok=x.ok;move(q.hold,{p:{x:q.x-.15,y:q.y+.08,z:q.z},s:j+1===d.cur?1.25:1});q.hold.traverse(o=>{if(o.name==='empty')o.material=mat(j+1===d.cur?'#ffd98a':'#d6cfbd',{transparent:true,opacity:.6})})});
        const q=r.st[(d.cur||6)-1];r.to.set(q.x+.85,q.y+.07,q.z+.25);r.face=0;r.boss.position.set(4,0,-1.5);r.cam={p:[0,2.75,-2.2],w:5.7,h:7.7,up:.2,yaw:0};r.tick=dt=>{const c=r.st[(d.cur||6)-1];if(c.m&&!still)c.m.rotation.y+=dt*.8}}}};

  /* 彩片 */
  const bits=[];const burst=(r,[x,y,z],cs,n)=>{if(still)return;const g=new BoxGeometry(.13,.13,.04);for(let i=0;i<n;i++){const m=new Mesh(g,mat(cs[i%cs.length]));m.position.set(x,y,z);r.scene.add(m);const a=Math.random()*6.28,s=1.5+Math.random()*3.5;bits.push({m,s:r.scene,v:[Math.cos(a)*s,2+Math.random()*5,Math.sin(a)*s*.6+1],t:1.6+Math.random()})}};
  const fly=dt=>{for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.t-=dt;b.v[1]-=9*dt;b.m.position.x+=b.v[0]*dt;b.m.position.y=Math.max(.04,b.m.position.y+b.v[1]*dt);b.m.position.z+=b.v[2]*dt;b.m.rotation.x+=dt*7;b.m.rotation.y+=dt*5;if(b.t<0){b.s.remove(b.m);bits.splice(i,1)}}};

  const size=()=>{const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};
  /* 鏡頭：保證主角放得進「上方列和下方面板之間」的空間 */
  const shoot=(dt,snap)=>{const c=R.cam,W=canvas.clientWidth||innerWidth,H=canvas.clientHeight||innerHeight,free=clamp((H-top-bot)/H,.22,1),t=Math.tan(camera.fov*Math.PI/360),d=Math.max(c.h/2/(t*free),c.w/2/(t*camera.aspect))+1.2,off=((top-bot)/2)/H,yaw=(c.yaw||0)+(still?0:Math.sin(time*.35)*.025),y=c.p[1]+d*c.up,want=[c.p[0]+Math.sin(yaw)*d,y,c.p[2]+Math.cos(yaw)*d,...c.p,off];
    if(!cam||snap)cam=want;else{const k=1-Math.exp(-dt*3.6);cam=cam.map((q,i)=>lerp(q,want[i],k))}camera.position.set(cam[0],cam[1],cam[2]);camera.lookAt(cam[3],cam[4],cam[5]);camera.setViewOffset(W,H,0,-cam[6]*H,W,H);R.sun.position.set(cam[3]+6,14,cam[5]+9);R.sun.target.position.set(cam[3],0,cam[5])};
  const step=(dt,snap)=>{time+=dt;const m=R.me,dx=R.to.x-m.position.x,dz=R.to.z-m.position.z,l=Math.hypot(dx,dz),sp=l>.06?Math.min(l*3.2,Math.max(7.5,l*1.8)):0;if(snap){m.position.copy(R.to);m.rotation.y=R.face}else{if(sp){m.position.x+=dx/l*sp*dt;m.position.z+=dz/l*sp*dt}m.position.y=lerp(m.position.y,R.to.y,1-Math.exp(-dt*8));m.rotation.y+=angle((l>.35?Math.atan2(dx,dz):R.face)-m.rotation.y)*(1-Math.exp(-dt*9))}walk(m,sp,dt);R.boss.lookAt(m.position.x,R.boss.position.y,m.position.z);walk(R.boss,0,dt);
    chase(snap?9:dt);R.tick?.(dt);fly(dt);const b=R.badge;if(b){b.show=b.show<0||snap?R.pct:lerp(b.show,R.pct,1-Math.exp(-dt*2));const y=b.y+(still?0:Math.sin(time*1.3)*.12);b.g.position.y=y;b.g.rotation.y=still?0:Math.sin(time*.6)*.35;const h=2.5*b.s,c=y-h+2*h*(b.show>99.5?1.2:b.show/100);b.up.constant=c;b.dn.constant=-c}shoot(dt,snap)};
  /* 手機打字時降低更新率，把效能留給鍵盤 */
  const coarse=matchMedia('(pointer:coarse)').matches;
  const frame=t=>{raf=requestAnimationFrame(frame);if(t-last<140&&coarse&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName))return;const dt=Math.min(.05,(t-last)/1000||.016);last=t;step(dt);renderer.render(R.scene,camera)};
  const vis=()=>{cancelAnimationFrame(raf);raf=0;if(!document.hidden&&on){last=performance.now();raf=requestAnimationFrame(frame)}};

  /* 點、左右滑、把高台上的系拖到別階 */
  const P=new Vector2();let down=null;
  const cast=x=>{const q=canvas.getBoundingClientRect();P.set((x.clientX-q.left)/q.width*2-1,1-(x.clientY-q.top)/q.height*2);ray.setFromCamera(P,camera);for(const h of ray.intersectObjects([...R.kids.children,R.me,R.boss],true)){let o=h.object;if(!down?.drag&&(within(o,R.me)||within(o,R.boss)))return null;if(o===down?.drag||down?.drag&&within(o,down.drag))continue;while(o&&!o.userData.pick)o=o.parent;if(!o)continue;const p=o.userData.pick;if(p[0]==='item'){const n=R.items.length,k=Math.abs(R.items.findIndex(x=>x.k===p[1])-R.i);if(Math.min(k,n-k)>2)return null}return{pick:p,at:h.point}}return null},within=(o,g)=>{while(o){if(o===g)return true;o=o.parent}return false};
  /* 點場景不要搶走輸入框的焦點 */
  const md=x=>x.preventDefault(),te=x=>x.cancelable&&x.preventDefault(),pd=x=>{if(!on||!x.isPrimary)return;if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))document.activeElement.blur();const h=cast(x);down={x:x.clientX,y:x.clientY,h,id:x.pointerId,n:0};if(x.pointerType==='mouse')canvas.setPointerCapture?.(x.pointerId)};
  const pm=x=>{if(!on)return;if(!down){canvas.style.cursor=x.pointerType==='mouse'&&cast(x)?'pointer':'';return}const dx=x.clientX-down.x;
    if(R.kind==='ring'){const n=Math.trunc(-dx/70);if(n!==down.n){const a=R.items,s=n-down.n;down.n=n;down.moved=true;onPick('item',a[((R.i+s)%a.length+a.length)%a.length].k)}}
    else if(R.kind==='steps'&&down.h?.pick[0]==='step'&&(down.drag||Math.hypot(dx,x.clientY-down.y)>10)){const q=R.st[down.h.pick[1]-1];if(!q.k||q.m?.getObjectByName('empty'))return;if(!down.drag){down.drag=q.hold;live.delete(q.hold)}cast(x);const d=camera.position.distanceTo(new Vector3(q.x,q.y,q.z))*.86;ray.ray.at(d,q.hold.position);q.hold.position.y-=.5}};
  const pu=x=>{if(!down)return;const D=down,far=Math.hypot(x.clientX-D.x,x.clientY-D.y)>12;if(D.drag){const h=x.type==='pointercancel'?null:cast(x);live.add(D.drag);down=null;if(h?.pick[0]==='step'&&h.pick[1]!==D.h.pick[1])onPick('swap',[D.h.pick[1],h.pick[1]]);return}down=null;if(!on||D.moved||far||x.type==='pointercancel')return;if(D.h)onPick(...D.h.pick)};
  const rooms={};
  return{
    open(name){v=name;R=rooms[v]??=room(v);on=true;cam=null;still=matchMedia('(prefers-reduced-motion:reduce)').matches;size();addEventListener('resize',size);document.addEventListener('visibilitychange',vis);canvas.addEventListener('pointerdown',pd);canvas.addEventListener('pointermove',pm);canvas.addEventListener('pointerup',pu);canvas.addEventListener('pointercancel',pu);canvas.addEventListener('mousedown',md);canvas.addEventListener('touchend',te,{passive:false})},
    show(d,pct){const K=kinds[d.kind],key=K.key(d),fresh=key!==R.key,sw=R.kind!==d.kind;R.pct=pct;if(fresh){clear(R);R.key=key;R.kind=d.kind;K.build(R,d)}K.show(R,d,fresh);if(sw||!raf)step(0,true);if(!raf&&on&&!document.hidden){last=performance.now();raf=requestAnimationFrame(frame)}},
    inset(a,b){top=a;bot=b},
    party(){const c=R.cam.p;burst(R,[c[0],c[1]+1.5,c[2]+.5],[R.a,R.b,'#e8c573','#ffffff'],120);R.me.userData.hop=R.boss.userData.hop=2.2},
    close(){on=false;down=null;cancelAnimationFrame(raf);raf=0;canvas.style.cursor='';camera.clearViewOffset();removeEventListener('resize',size);document.removeEventListener('visibilitychange',vis);for(const[a,b]of[['pointerdown',pd],['pointermove',pm],['pointerup',pu],['pointercancel',pu],['mousedown',md],['touchend',te]])canvas.removeEventListener(a,b)},
    /* 測試用 */
    debug:{cam:()=>[...R.cam.p,R.cam.w,R.cam.h,top,bot].join(),run(s){cancelAnimationFrame(raf);for(let k=0;k<s*30;k++)step(1/30);renderer.render(R.scene,camera)},spot(type,val){let o;R.kids.traverse(x=>{const p=x.userData.pick;if(p&&p[0]===type&&String(p[1])===String(val))o=type==='step'?x:o??x});const p=new Vector3();o.updateWorldMatrix(true,true);let m=null;o.traverse(x=>{if(!m&&x.isMesh)m=x});m.getWorldPosition(p);p.project(camera);return[(p.x+1)/2*canvas.clientWidth,(1-p.y)/2*canvas.clientHeight]}}
  };
}
