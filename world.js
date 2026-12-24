/* 命運收服大師的建模世界：一條路串起三座道館，騎腳踏車過去。
   用法：const w=createWorld({canvas,data,dark,onNear,onAuto,font}); w.start(); w.stop(); w.setProgress(v,百分比); w.goTo(v); w.input(x,y)
   座標：x 右、z 前、y 上，單位約等於公尺。 */
import {Scene,PerspectiveCamera,WebGLRenderer,Color,Fog,HemisphereLight,DirectionalLight,Group,Mesh,InstancedMesh,Object3D,Vector3,Plane,Shape,CatmullRomCurve3,BufferGeometry,Float32BufferAttribute,PlaneGeometry,BoxGeometry,CylinderGeometry,ConeGeometry,SphereGeometry,TorusGeometry,IcosahedronGeometry,OctahedronGeometry,CircleGeometry,ExtrudeGeometry,ShapeGeometry,MeshStandardMaterial,MeshLambertMaterial,MeshBasicMaterial,CanvasTexture,SRGBColorSpace,DoubleSide,PCFSoftShadowMap} from './three.js';

const ORDER=['explore','prepare','decide'];
const ROAD=[[0,46],[-14,20],[-30,-6],[-14,-34],[16,-44],[44,-26],[50,6],[30,32],[44,60],[74,66],[98,50]];
const GYMS={explore:{at:2,out:[-1,0]},prepare:{at:5,out:[1,-.6]},decide:{at:9,out:[0,1]}};
const LAKE={x:8,z:-8,r:15};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));

export function createWorld({canvas,data,dark=false,onNear=()=>{},onAuto=()=>{},fest='',festival=null,items={},onFind=()=>{},isDay=()=>true,font='Cubic, CubicAll, "Noto Sans TC", sans-serif'}){
  let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  const C=dark?{sky:'#2c3a63',fog:'#3b4a74',ground:fest==='xmas'?'#8fa3bd':'#3f7365',ground2:fest==='xmas'?'#a5b6cc':'#4b836a',road:'#535b70',edge:'#cfd5e4',hill:'#3b5878',leaf:['#2f6b5b','#3b7d62','#4b8a6a'],water:'#4c74b8',cloud:'#7683ad',sun:2.1,hemi:2.5}
    :{sky:'#a9d2ff',fog:'#c6e0ff',ground:fest==='xmas'?'#e3efec':'#8fd08a',ground2:fest==='xmas'?'#f4f8f6':'#a8dc92',road:'#747b88',edge:'#ffffff',hill:'#7cb6b4',leaf:['#3fa36b','#57b574','#7cc77a'],water:'#5aa5f2',cloud:'#ffffff',sun:2.6,hemi:1.7};
  const renderer=new WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFSoftShadowMap;renderer.localClippingEnabled=true;
  const scene=new Scene();scene.background=new Color(C.sky);scene.fog=new Fog(C.fog,55,170);
  const camera=new PerspectiveCamera(55,1,.1,400);
  scene.add(new HemisphereLight(dark?'#8fa0ff':'#ffffff',dark?'#2a4a55':'#9fc79a',C.hemi));
  const sun=new DirectionalLight(dark?'#b9c6ff':'#fff3dc',C.sun);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:120});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
  const mats=new Map(),mat=(c,o={})=>{const k=c+JSON.stringify(o);if(!mats.has(k))mats.set(k,new MeshStandardMaterial({color:c,roughness:.85,flatShading:true,...o}));return mats.get(k)};
  const add=(p,g,m,x=0,y=0,z=0,s=true)=>{const a=new Mesh(g,m);a.position.set(x,y,z);a.castShadow=s;a.receiveShadow=true;p.add(a);return a};

  /* 道路曲線 */
  const curve=new CatmullRomCurve3(ROAD.map(([x,z])=>new Vector3(x,0,z)),false,'centripetal');
  const N=420,S=curve.getSpacedPoints(N),TAN=S.map((p,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(N,i+1)];return new Vector3(b.x-a.x,0,b.z-a.z).normalize()});
  const nearest=(x,z)=>{let k=0,m=1e9;for(let i=0;i<=N;i++){const d=(S[i].x-x)**2+(S[i].z-z)**2;if(d<m){m=d;k=i}}return[k,Math.sqrt(m)]};
  const gyms={};
  for(const v of ORDER){const g=GYMS[v],[x,z]=ROAD[g.at],[i]=nearest(x,z),t=TAN[i];let nx=-t.z,nz=t.x;if(nx*g.out[0]+nz*g.out[1]<0){nx=-nx;nz=-nz}
    gyms[v]={i,road:S[i],x:S[i].x+nx*16,z:S[i].z+nz*16,nx,nz,rot:Math.atan2(-nx,-nz)}}

  /* 地形：平緩起伏，道館和湖邊壓平 */
  const height=(x,z)=>{let h=Math.sin(x*.055+1)*Math.cos(z*.048)*1.5+Math.sin((x+z)*.031)*1.1;
    for(const v of ORDER){const g=gyms[v];h*=smooth(13,30,Math.hypot(x-g.x,z-g.z))}
    const l=Math.hypot(x-LAKE.x,z-LAKE.z);h*=smooth(LAKE.r,LAKE.r+14,l);return h-(1-smooth(LAKE.r-6,LAKE.r+1,l))*2.4};
  {const g=new PlaneGeometry(420,420,150,150).rotateX(-Math.PI/2).translate(30,0,10),p=g.attributes.position,c=[],a=new Color(C.ground),b=new Color(C.ground2),o=new Color(),sand=new Color(dark?'#6d7a8f':'#f0dfae');
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,height(x,z));o.copy(a).lerp(b,.5+.5*Math.sin(x*.13)*Math.cos(z*.11));const l=Math.hypot(x-LAKE.x,z-LAKE.z);if(l<LAKE.r+1.5)o.lerp(sand,1-smooth(LAKE.r-1,LAKE.r+1.5,l));c.push(o.r,o.g,o.b)}
    g.setAttribute('color',new Float32BufferAttribute(c,3));g.computeVertexNormals();add(scene,g,new MeshLambertMaterial({vertexColors:true}),0,0,0,false)}
  const water=add(scene,new CircleGeometry(LAKE.r+.5,40).rotateX(-Math.PI/2),new MeshStandardMaterial({color:C.water,roughness:.25,metalness:.1}),LAKE.x,-.75,LAKE.z,false);

  /* 沿著一串點鋪出帶狀路面；寬度可以是數字，也可以隨位置變化 */
  const ribbon=(pts,tan,w0,w1,lift,color,keep=()=>true)=>{const pos=[],idx=[];pts.forEach((p,i)=>{const t=tan[i];for(const q of[w0,w1]){const w=typeof q==='function'?q(i):q;const x=p.x-t.z*w,z=p.z+t.x*w;pos.push(x,height(x,z)+lift,z)}if(i&&keep(i)){const a=i*2;idx.push(a-2,a-1,a,a-1,a+1,a)}});
    const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return add(scene,g,new MeshLambertMaterial({color,side:DoubleSide}),0,0,0,false)};
  /* 自然小徑：邊緣不整齊的泥土路，中間被踩得比較淺，路邊有碎石和草叢 */
  const snow=fest==='xmas',SOIL=dark?['#6b6472','#7d7480','#8a808a']:snow?['#dccdb4','#cdb896','#dac8a8']:['#bccf95','#c7b08a','#d9c7a4'];
  const edge=(b,s)=>i=>s*(b+Math.sin(i*.31+s)*.32+Math.sin(i*.83+s*2)*.2);
  ribbon(S,TAN,edge(4,-1),edge(4,1),.06,SOIL[0]);ribbon(S,TAN,edge(3.3,-1),edge(3.3,1),.1,SOIL[1]);ribbon(S,TAN,i=>-1.5+Math.sin(i*.17)*.35,i=>1.5+Math.sin(i*.17)*.35,.14,SOIL[2]);
  for(const v of ORDER){const g=gyms[v],p=[],t=[];for(let k=0;k<=8;k++){const d=2.6+k*.85;p.push({x:g.road.x+g.nx*d,z:g.road.z+g.nz*d});t.push({x:g.nx,z:g.nz})}ribbon(p,t,-2.1,2.1,.12,SOIL[2])}
  {const p=S[N];add(scene,new CylinderGeometry(6,6,.3,14),mat(SOIL[1]),p.x,height(p.x,p.z)+.02,p.z,false);const q=S[0];add(scene,new CylinderGeometry(6,6,.3,14),mat(SOIL[1]),q.x,height(q.x,q.z)+.02,q.z,false)}

  /* 文字招牌 */
  const label=(text,bg,fg,w=512,h=128,size=74)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.font=`${size}px ${font}`;x.textAlign='center';x.textBaseline='middle';x.fillText(text,w/2,h/2+4);const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.anisotropy=4;return new MeshBasicMaterial({map:t})};

  /* 道館 */
  const gold=mat('#e2bd6b',{metalness:.35,roughness:.4}),glass=mat(dark?'#ffe3a1':'#5d6f86',dark?{emissive:'#ffcf70',emissiveIntensity:.8}:{roughness:.3}),stone=mat(dark?'#767fae':'#eef0f7');
  const half=(r1,r2,h,seg,side)=>new CylinderGeometry(r1,r2,h,seg,1,false,side<0?Math.PI:0,Math.PI);
  const shapes={
    explore(g,[a,b]){for(const s of[-1,1]){const c=mat(s<0?a:b);add(g,half(6.2,6.2,4,16,s),mat(dark?'#b9bfe0':'#fff6ea'),0,2.6,0);
        add(g,new SphereGeometry(7,20,8,s<0?-Math.PI/2:Math.PI/2,Math.PI,0,Math.PI/2).scale(1,.62,1),c,0,4.6,0);add(g,half(7.25,7.25,.5,24,s),c,0,4.5,0)}
      for(let i=0;i<10;i++){const t=(i+.5)/10*Math.PI*2;if(Math.cos(t)>.86)continue;add(g,new CylinderGeometry(.34,.4,3.9,8),stone,Math.sin(t)*6.6,2.5,Math.cos(t)*6.6)}
      add(g,new CylinderGeometry(1.1,1.5,.7,12),gold,0,9.1,0);return[6.3,11.9]},
    prepare(g,[a,b]){[[7,6.6,3.6,2.3],[5.6,5.2,2.6,5.5],[4,3.4,2.1,7.9]].forEach(([r,q,h,y])=>{for(const s of[-1,1])add(g,half(q,r,h,3,s),mat(s<0?a:b,{roughness:.55}),0,y,0);add(g,new CylinderGeometry(q+.28,q+.28,.28,6),gold,0,y+h/2+.05,0)});
      for(const s of[-1,1])for(const y of[2.3,5.5])for(const k of[-1,1])add(g,new BoxGeometry(.18,1.5,1.1),glass,s*(y<3?5.95:4.75),y,k*1.5+(-.3),false);return[6,12]},
    decide(g,[a,b]){add(g,new BoxGeometry(11,4.4,8.4),mat(dark?'#b9bfe0':'#fff8f2'),0,2.7,0);
      for(const s of[-1,1]){const p=new Shape();p.moveTo(0,0);p.lineTo(s*6.4,0);p.lineTo(s*9.2,7.6);p.lineTo(s*7.4,7);p.lineTo(s*4.6,3.3);p.lineTo(0,2.2);p.closePath();
        const w=new ExtrudeGeometry(p,{depth:9.4,bevelEnabled:true,bevelSize:.18,bevelThickness:.18,bevelSegments:1});add(g,w,mat(s<0?a:b,{side:DoubleSide}),0,4.6,-4.7);for(const k of[-2,2])add(g,new BoxGeometry(.16,1.7,1.3),glass,s*5.52,2.9,k,false);add(g,new BoxGeometry(1.5,1.7,.16),glass,s*3.9,2.9,4.22,false)}
      add(g,new CylinderGeometry(.5,1.1,1.1,8),gold,0,7.1,0);return[4.3,10.7]}};
  const badges={};
  /* 徽章：跟平面版同一份切面資料，用水平裁切面做出由下往上的揭露 */
  const makeBadge=(v,x,y,z)=>{const{rim,facets}=data[v].gem,g=new Group(),k=.075,sh=(p,q=1)=>{const s=new Shape();p.forEach(([a,b],i)=>s[i?'lineTo':'moveTo']((a-32)*k*q,(32-b)*k*q));s.closePath();return s};
    const up=new Plane(new Vector3(0,-1,0),0),down=new Plane(new Vector3(0,1,0),0),gm=new MeshStandardMaterial({color:'#e8c573',metalness:.4,roughness:.35,clippingPlanes:[up],side:DoubleSide}),sm=new MeshStandardMaterial({color:dark?'#8b94ab':'#c3cad6',roughness:.8,emissive:dark?'#8b94ab':'#c3cad6',emissiveIntensity:.35,clippingPlanes:[down],side:DoubleSide});
    for(const p of rim){const e=new ExtrudeGeometry(sh(p,1.07),{depth:.5,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:1}).translate(0,0,-.25);add(g,e,gm);add(g,e,sm)}
    for(const[p,c]of facets){const m=new MeshBasicMaterial({color:c,clippingPlanes:[up],side:DoubleSide}),q=new ShapeGeometry(sh(p));add(g,q,m,0,0,.32,false);add(g,q,m,0,0,-.32,false)}
    g.position.set(x,y,z);scene.add(g);badges[v]={g,up,down,y,p:0,show:0}};
  for(const v of ORDER){const s=gyms[v],g=new Group();g.position.set(s.x,0,s.z);g.rotation.y=s.rot;scene.add(g);
    add(g,new CylinderGeometry(9.4,9.8,.5,36),stone,0,.2,0,false);
    const[f,top]=shapes[v](g,data[v].colors);
    for(let i=0;i<2;i++)add(g,new BoxGeometry(4.6-i*.5,.25,1.2),stone,0,.55+i*.2,f+1.5-i*.5,false);
    add(g,new BoxGeometry(4,3.5,1.2),gold,0,2.35,f-.1);add(g,new BoxGeometry(3,2.9,.3),glass,0,2.05,f+.45,false);add(g,new BoxGeometry(.1,2.9,.34),gold,0,2.05,f+.47,false);
    add(g,new BoxGeometry(6.4,1.7,.4),gold,0,4.9,f+1.05);const l=add(g,new PlaneGeometry(6,1.4),label(data[v].name,dark?'#3a4150':'#fffdf7',dark?'#f3efe2':'#3d4654',600,140,92),0,4.9,f+1.27,false);l.receiveShadow=false;
    makeBadge(v,s.x,top+1.6,s.z);
    for(const k of[-1,1]){const X=k*6.4,Z=f+1.6,p=new Group();p.position.set(X,0,Z);g.add(p);add(p,new CylinderGeometry(.08,.08,4.2,6),stone,0,2.3,0);const b=new Shape();b.moveTo(0,0);b.lineTo(k*1.5,-.45);b.lineTo(0,-.95);b.closePath();const flag=add(p,new ShapeGeometry(b),mat(data[v].colors[k<0?0:1],{side:DoubleSide}),k*.08,4.3,0);flag.name='flag'}}

  /* 節慶用的位置：路燈和聖誕樹 */
  const party={lamps:[]};{const i=17,t=TAN[i],x=S[i].x-t.z*9.4,z=S[i].z+t.x*9.4;party.tree={x,y:height(x,z),z}}
  /* 樹、花、石頭：避開道路、道館、湖 */
  const solids=ORDER.map(v=>({x:gyms[v].x,z:gyms[v].z,r:8.2})),houses=[];if(fest==='xmas')solids.push({x:party.tree.x,z:party.tree.z,r:2.6});
  const free=(x,z,road,gym=13)=>(fest!=='xmas'||Math.hypot(x-party.tree.x,z-party.tree.z)>7)&&nearest(x,z)[1]>road&&ORDER.every(v=>Math.hypot(x-gyms[v].x,z-gyms[v].z)>gym&&Math.hypot(x-lerp(gyms[v].road.x,gyms[v].x,.45),z-lerp(gyms[v].road.z,gyms[v].z,.45))>7)&&ORDER.every(v=>{const g=gyms[v],a=x-g.road.x,b=z-g.road.z,d=-(a*g.nx+b*g.nz),e=Math.abs(a*g.nz-b*g.nx);return!(d>-2&&d<27&&e<11)})&&Math.hypot(x-LAKE.x,z-LAKE.z)>LAKE.r+2;
  const roofs=['#6f93bd','#e2655f','#f0a04b','#4fae72','#8d68c9'];
  for(let k=0;k<200&&houses.length<13;k++){const i=Math.floor(rnd()*N),s=rnd()<.5?-1:1,t=TAN[i],d=11+rnd()*5,x=S[i].x-t.z*s*d,z=S[i].z+t.x*s*d;if(!free(x,z,9.5,18)||houses.some(h=>Math.hypot(h.x-x,h.z-z)<11))continue;
    const g=new Group(),w=4+rnd()*1.4,h=2.6+rnd()*1.2;g.position.set(x,height(x,z),z);g.rotation.y=Math.atan2(t.z*s,-t.x*s);scene.add(g);add(g,new BoxGeometry(w,h+1,4),mat(dark?'#a7aed6':['#fff8ec','#f3f6ff','#fdeee8'][houses.length%3]),0,h/2-.5,0);
    const r=new Shape();r.moveTo(-w/2-.5,0);r.lineTo(0,1.9);r.lineTo(w/2+.5,0);r.closePath();add(g,new ExtrudeGeometry(r,{depth:4.9,bevelEnabled:false}),mat(roofs[houses.length%5]),0,h,-2.45);
    add(g,new BoxGeometry(.95,1.8,.1),mat('#8a5b45'),-.8,.9,2.03,false);add(g,new BoxGeometry(1.1,1,.1),glass,1,1.55,2.03,false);houses.push({x,z});solids.push({x,z,r:3.6})}
  const inst=(geo,m,list,shadow=true)=>{const a=new InstancedMesh(geo,m,list.length),o=new Object3D(),c=new Color();list.forEach((p,i)=>{o.position.set(p.x,p.y,p.z);o.rotation.set(0,p.r||0,0);o.scale.set(p.s,p.s*(p.h||1),p.s);o.updateMatrix();a.setMatrixAt(i,o.matrix);if(p.c)a.setColorAt(i,c.set(p.c))});a.castShadow=shadow;a.receiveShadow=true;a.frustumCulled=false;scene.add(a);return a};
  const round=[],pine=[],trunk=[],flower=[],rock=[];
  for(let k=0;k<1500&&round.length+pine.length<250;k++){const x=-75+rnd()*215,z=-90+rnd()*200;if(!free(x,z,6.2)||houses.some(h=>Math.hypot(h.x-x,h.z-z)<5))continue;const y=height(x,z),s=.8+rnd()*.8,c=C.leaf[Math.floor(rnd()*3)],near=nearest(x,z)[1]<16;
    trunk.push({x,y:y+.7*s,z,s});if(rnd()<.55)round.push({x,y:y+2.5*s,z,s,r:rnd()*6,h:1.1,c});else{pine.push({x,y:y+2.1*s,z,s:s*1.15,c});pine.push({x,y:y+3.4*s,z,s:s*.82,c})}if(near)solids.push({x,z,r:.7})}
  for(let k=0;k<900&&flower.length<230;k++){const i=Math.floor(rnd()*N),s=rnd()<.5?-1:1,t=TAN[i],d=4.8+rnd()*6,x=S[i].x-t.z*s*d,z=S[i].z+t.x*s*d;if(!free(x,z,4.6,10.5))continue;flower.push({x,y:height(x,z)+.18,z,s:.8+rnd()*.6,c:['#ffffff','#ffd35c','#ff9db0','#c3a6ff'][k%4]})}
  for(let k=0;k<300&&rock.length<40;k++){const x=-60+rnd()*180,z=-75+rnd()*170;if(free(x,z,6))rock.push({x,y:height(x,z)+.1,z,s:.4+rnd()*.7,r:rnd()*6,h:.7})}
  inst(new CylinderGeometry(.2,.3,1.6,6),mat(dark?'#5d5470':'#9a7458'),trunk);inst(new IcosahedronGeometry(1.55,1),mat('#ffffff'),round);inst(new ConeGeometry(1.45,2.3,7),mat('#ffffff'),pine);
  inst(new IcosahedronGeometry(.17,0),mat('#ffffff'),flower,false);inst(new IcosahedronGeometry(1,0),mat(dark?'#5a6396':'#c3c9da'),rock);
  /* 小徑邊的碎石和草叢 */
  {const peb=[],tuft=[];for(let i=2;i<N-1;i++)for(const s of[-1,1]){const t=TAN[i],y0=k=>{const x=S[i].x-t.z*s*k,z=S[i].z+t.x*s*k;return{x,z,y:height(x,z)}};if(ORDER.some(v=>Math.hypot(S[i].x-gyms[v].road.x,S[i].z-gyms[v].road.z)<4))continue;
      if(rnd()<.34)peb.push({...y0(3.3+rnd()*.9),s:.14+rnd()*.24,h:.6,r:rnd()*6});if(rnd()<.06)peb.push({...y0(rnd()*2.6),s:.08+rnd()*.08,h:.4,r:rnd()*6});if(rnd()<.5){const p=y0(3.9+rnd()*1.1);tuft.push({...p,y:p.y+.2,s:.7+rnd()*.6,r:rnd()*6,c:snow&&!dark?['#a9c7b0','#c9dccf'][i%2]:C.leaf[i%3]})}}
    inst(new IcosahedronGeometry(1,0),mat(dark?'#767086':'#b9b2a4'),peb);inst(new ConeGeometry(.16,.5,4),mat('#ffffff'),tuft,false)}
  /* 小徑燈：木樁掛燈 */
  {const post=[],lamp=[];for(let i=14;i<N-8;i+=26){const s=(i/26|0)%2?1:-1,t=TAN[i],x=S[i].x-t.z*s*4.7,z=S[i].z+t.x*s*4.7;if(ORDER.some(v=>Math.abs(gyms[v].i-i)<9))continue;const y=height(x,z);post.push({x,y:y+1.9,z,s:1});party.lamps.push({x,y:y+3.7,z,tx:t.x,tz:t.z});lamp.push({x,y:y+3.95,z,s:1})}
    inst(new CylinderGeometry(.11,.15,3.8,6),mat(dark?'#6d5648':'#9a7458'),post);inst(new BoxGeometry(.46,.56,.46),mat('#fff3c9',{emissive:'#ffd97a',emissiveIntensity:dark?1.8:.35}),lamp,false)}
  /* 指路牌 */
  for(const v of ORDER){const i=Math.max(6,gyms[v].i-34),t=TAN[i],s=gyms[v].nx*-t.z+gyms[v].nz*t.x>0?1:-1,x=S[i].x-t.z*s*5,z=S[i].z+t.x*s*5,g=new Group();g.position.set(x,height(x,z),z);g.rotation.y=Math.atan2(-t.x,-t.z);scene.add(g);
    for(const k of[-1.2,1.2])add(g,new CylinderGeometry(.11,.13,2.6,6),mat(dark?'#6d5648':'#9a7458'),k,1.3,0);add(g,new BoxGeometry(3.7,1.15,.16),mat('#ffffff'),0,2.4,0);add(g,new PlaneGeometry(3.5,.95),label(s>0?data[v].name+' →':'← '+data[v].name,dark?'#3a4150':'#fffdf7',dark?'#f3efe2':'#3d4654',560,152,84),0,2.4,.09,false)}
  /* 遠山和雲 */
  for(let i=0;i<20;i++){const a=i/20*Math.PI*2+rnd()*.2,d=130+rnd()*25,r=22+rnd()*20,h=16+rnd()*24;add(scene,new ConeGeometry(r,h,6),new MeshLambertMaterial({color:C.hill,flatShading:true}),30+Math.cos(a)*d,h/2-3,10+Math.sin(a)*d,false)}
  const clouds=[];for(let i=0;i<11;i++){const g=new Group(),m=new MeshLambertMaterial({color:C.cloud,flatShading:true,fog:false,emissive:C.cloud,emissiveIntensity:dark?.1:.35});for(let k=0;k<4;k++)add(g,new IcosahedronGeometry(2+rnd()*1.8,1),m,k*2.5-3.7,rnd(),rnd()*1.6,false);g.scale.setScalar(1+rnd());g.position.set(-90+rnd()*230,30+rnd()*14,-110+rnd()*230);scene.add(g);clouds.push(g)}

  /* 騎士和腳踏車。前進方向是本地 +z */
  const rider=new Group(),lean=new Group();rider.add(lean);scene.add(rider);
  const steel=mat('#e07a5f',{metalness:.2,roughness:.4}),black=mat('#2b3038'),skin=mat('#f0c3a0'),shirt=mat('#ffffff'),pants=mat('#4d5a70'),shoe=mat('#f4f4f1'),V=(x,y,z)=>new Vector3(x,y,z),yAxis=V(0,1,0);
  const bar=(m,r,p=lean)=>{const a=add(p,new CylinderGeometry(r,r,1,8),m);a.set=(A,B)=>{const d=B.clone().sub(A),l=d.length();a.position.copy(A).addScaledVector(d,.5);a.scale.y=l;a.quaternion.setFromUnitVectors(yAxis,d.divideScalar(l||1));return a};return a};
  const wheel=z=>{const g=new Group();g.position.set(0,.5,z);lean.add(g);add(g,new TorusGeometry(.45,.055,8,26).rotateY(Math.PI/2),black);add(g,new CylinderGeometry(.06,.06,.16,8).rotateZ(Math.PI/2),gold);for(let i=0;i<5;i++)add(g,new BoxGeometry(.015,.86,.015),stone,0,0,0,false).rotation.x=i/5*Math.PI;return g};
  const rear=wheel(-.72),front=wheel(.72),BB=V(0,.52,-.08),SEAT=V(0,1.02,-.32),HEAD=V(0,1.04,.5);
  for(const[a,b]of[[BB,SEAT],[BB,HEAD],[SEAT,HEAD],[SEAT,V(0,.5,-.72)],[BB,V(0,.5,-.72)],[HEAD,V(0,.5,.72)],[HEAD,V(0,1.26,.46)]])bar(steel,.038).set(a,b);
  add(lean,new BoxGeometry(.2,.07,.34),black,0,1.08,-.36);bar(black,.03).set(V(-.3,1.27,.42),V(.3,1.27,.42));
  {const b=new Group();b.position.set(0,1.12,.74);lean.add(b);add(b,new BoxGeometry(.42,.28,.3),mat('#d9a766'));add(b,new IcosahedronGeometry(.11,0),mat('#e2655f'),-.09,.17,0);add(b,new IcosahedronGeometry(.11,0),mat('#4fae72'),.1,.17,.02)}
  const HIP=V(0,1.18,-.32),NECK=V(0,1.72,-.06);bar(shirt,.19).set(HIP,NECK);add(lean,new SphereGeometry(.2,12,10),pants,0,1.18,-.32);
  const pack=add(lean,new BoxGeometry(.34,.44,.2),mat('#5fa58c'),0,1.56,-.42);pack.rotation.x=.42;add(lean,new BoxGeometry(.24,.16,.08),mat('#8cc7ae'),0,1.48,-.55).rotation.x=.42;
  const head=new Group();head.position.set(0,1.98,.02);lean.add(head);add(head,new SphereGeometry(.23,16,12),mat('#f0c3a0',{flatShading:false}));add(head,new SphereGeometry(.275,16,8,0,Math.PI*2,0,Math.PI/2),mat('#f2b84b',{flatShading:false}),0,.03,-.02);add(head,new BoxGeometry(.07,.05,.5),mat('#ffffff'),0,.29,-.03);add(head,new SphereGeometry(.2,12,10),mat('#3a2c2a',{flatShading:false}),0,-.05,-.09);for(const s of[-1,1])add(head,new SphereGeometry(.028,8,6),black,s*.085,.0,.215,false);
  const limbs=[-1,1].map(s=>({s,thigh:bar(pants,.085),shin:bar(pants,.065),foot:add(lean,new BoxGeometry(.13,.09,.26),shoe),pedal:add(lean,new BoxGeometry(.16,.03,.1),black),crank:bar(gold,.022)}));
  for(const s of[-1,1]){const E=V(s*.33,1.42,.16);bar(shirt,.07).set(V(s*.19,1.66,-.06),E);bar(skin,.05).set(E,V(s*.27,1.3,.42))}
  const pose=a=>{for(const L of limbs){const t=a+(L.s>0?0:Math.PI),P=V(L.s*.14,BB.y-Math.cos(t)*.18,BB.z+Math.sin(t)*.18),A=V(L.s*.15,P.y+.1,P.z-.03),H=V(L.s*.11,1.14,-.3),d=A.clone().sub(H),l=Math.min(d.length(),.879),h=Math.sqrt(Math.max(0,.44*.44-l*l/4)),n=V(0,-d.z,d.y).normalize();if(n.z<0)n.negate();const K=H.clone().addScaledVector(d,.5).addScaledVector(n,h);
      L.thigh.set(H,K);L.shin.set(K,A);L.foot.position.set(P.x,P.y+.07,P.z+.04);L.pedal.position.copy(P);L.crank.set(V(L.s*.07,BB.y,BB.z),V(L.s*.07,P.y,P.z))}};

  const fs=fest&&festival?festival(fest,{scene,add,mat,posts:party,spot:height,still:()=>still,onGift:(x,y,z)=>{const hit=items.bag&&Math.random()<.45;if(hit)sparkle(x,y,z,'bag');onFind(hit?'bag':'')}}):null;

  /* 道具：用跟平面版同一張點陣圖疊成立體的小羽毛，漂在小徑上，騎過去就撿到 */
  const voxel=id=>{const{px,pal}=items[id],g=new Group(),L=[];px.forEach((q,j)=>[...q].forEach((c,i)=>pal[c]&&L.push([i-px[0].length/2+.5,px.length/2-j-.5,pal[c]])));const a=new InstancedMesh(new BoxGeometry(.13,.13,.13),new MeshStandardMaterial({color:'#ffffff',roughness:.5,emissive:'#ffffff',emissiveIntensity:.08}),L.length),o=new Object3D(),c=new Color();L.forEach(([x,y,k],i)=>{o.position.set(x*.13,y*.13,0);o.updateMatrix();a.setMatrixAt(i,o.matrix);a.setColorAt(i,c.set(k))});a.castShadow=true;g.add(a);return g};
  const drops=[],fx=[];let wait=10;
  const sparkle=(x,y,z,id)=>{const g=voxel(id);g.position.set(x,y+.6,z);scene.add(g);fx.push({g,t:0,y:y+.6})};
  /* 出現在前方的小徑上，偏左或偏右一點，順著騎就看得到 */
  const wild=()=>{const[i]=nearest(me.x,me.z),f=Math.sin(me.a)*TAN[i].x+Math.cos(me.a)*TAN[i].z>=0?1:-1,L=curve.getLength()/N;for(const d of[f,-f]){const k=Math.round(i+d*(16+Math.random()*16)/L);if(k<4||k>N-4)continue;const o=(Math.random()-.5)*3.2;return[S[k].x-TAN[k].z*o,S[k].z+TAN[k].x*o]}return null};
  const drop=id=>{const p=wild();if(!p)return false;const g=voxel(id),y=height(p[0],p[1])+1.15;add(g,new TorusGeometry(.85,.05,6,28).rotateX(Math.PI/2),mat('#ffd35c',{emissive:'#ffc22e',emissiveIntensity:.8}),0,-1,0,false);g.position.set(p[0],y,p[1]);scene.add(g);drops.push({id,g,x:p[0],z:p[1],y,t:0});return true};
  const loot=dt=>{if((wait-=dt)<0){wait=35+Math.random()*25;if(items.hooh&&isDay()&&!drops.length&&Math.random()<.4)drop('hooh')}
    for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.t+=dt;d.g.rotation.y+=dt*1.6;d.g.position.y=d.y+(still?0:Math.sin(time*2.2)*.16);if(Math.hypot(d.x-me.x,d.z-me.z)<2.4){scene.remove(d.g);drops.splice(i,1);sparkle(d.x,d.y,d.z,d.id);onFind(d.id)}else if(d.t>120){scene.remove(d.g);drops.splice(i,1)}}
    for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;f.g.position.y=f.y+f.t*1.8;f.g.rotation.y+=dt*9;f.g.scale.setScalar(Math.max(.01,1-f.t/1.3));if(f.t>1.3){scene.remove(f.g);fx.splice(i,1)}}};

  /* 移動 */
  const me={x:S[5].x,z:S[5].z,a:Math.atan2(TAN[5].x,TAN[5].z),v:0,roll:0,ped:0},joy={x:0,y:0},keys=new Set();let auto=null,near=null,raf=0,last=0,cam=null,time=0,still=false;
  const setAuto=v=>{auto=v;onAuto(v)};
  const KEY={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
  const kd=e=>{const k=KEY[e.code];if(!k||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();keys.add(k)},ku=e=>keys.delete(KEY[e.code]),blur=()=>keys.clear();
  const step=dt=>{
    let gas=(keys.has('u')?1:0)-(keys.has('d')?1:0)-joy.y,turn=(keys.has('l')?1:0)-(keys.has('r')?1:0)-joy.x;gas=clamp(gas,-1,1);turn=clamp(turn,-1,1);
    if(Math.abs(joy.x)>.25&&gas>=0)gas=Math.max(gas,.45);
    if(auto&&(Math.abs(gas)>.2||Math.abs(turn)>.2))setAuto(null);
    const[i,off]=nearest(me.x,me.z);
    if(auto){const g=gyms[auto],dir=Math.sign(g.i-i),left=Math.abs(g.i-i)*curve.getLength()/N;if(left<1.2&&off<3){setAuto(null);gas=0;me.v*=.4}else{const k=clamp(i+(off>4?0:dir*9),0,N),want=Math.atan2(S[k].x-me.x,S[k].z-me.z),e=angle(want-me.a);turn=clamp(e*2.6,-1,1);gas=Math.abs(e)>1.2?.3:clamp(left/9,.28,1)}}
    else if(gas>.1&&Math.abs(turn)<.08&&off<4.2){const f=Math.cos(me.a)*TAN[i].z+Math.sin(me.a)*TAN[i].x>=0?1:-1,k=clamp(i+f*7,0,N);if(Math.hypot(S[k].x-me.x,S[k].z-me.z)>2){const e=angle(Math.atan2(S[k].x-me.x,S[k].z-me.z)-me.a);if(Math.abs(e)<.9)turn=clamp(e*1.6,-.7,.7)}}
    const max=(off<4.4?13:7.5),target=gas>=0?gas*max:gas*3.5;me.v=lerp(me.v,target,1-Math.exp(-dt*(Math.abs(target)<Math.abs(me.v)?2.6:1.7)));if(Math.abs(me.v)<.03&&!gas)me.v=0;
    const grip=clamp(Math.abs(me.v)/3,0,1);me.a+=turn*1.9*grip*dt*(me.v<0?-1:1);me.x+=Math.sin(me.a)*me.v*dt;me.z+=Math.cos(me.a)*me.v*dt;
    for(const s of solids){const dx=me.x-s.x,dz=me.z-s.z,d=Math.hypot(dx,dz),r=s.r+.6;if(d<r&&d>0){me.x=s.x+dx/d*r;me.z=s.z+dz/d*r;me.v*=.96}}
    {const dx=me.x-LAKE.x,dz=me.z-LAKE.z,d=Math.hypot(dx,dz);if(d<LAKE.r&&d>0){me.x=LAKE.x+dx/d*LAKE.r;me.z=LAKE.z+dz/d*LAKE.r;me.v*=.9}const ex=me.x-30,ez=me.z-10,e=Math.hypot(ex,ez);if(e>112){me.x=30+ex/e*112;me.z=10+ez/e*112}}
    me.roll=lerp(me.roll,-turn*grip*.24,1-Math.exp(-dt*7));me.ped+=me.v*dt*1.15;rear.rotation.x+=me.v*dt/.5;front.rotation.x+=me.v*dt/.5;
    let n=null;for(const v of ORDER){const g=gyms[v];if(Math.min(Math.hypot(me.x-g.road.x,me.z-g.road.z),Math.hypot(me.x-g.x-g.nx*-9,me.z-g.z-g.nz*-9))<8)n=v}if(n!==near){near=n;onNear(n)}
  };
  /* 拖曳畫面看四周；騎起來之後會慢慢轉回前方 */
  const look={y:0,p:0,hold:false,t:0};
  const place=(dt,snap)=>{if(!look.hold&&(look.t+=dt)>1.2&&Math.abs(me.v)>1){const k=1-Math.exp(-dt*2);look.y=lerp(look.y,0,k);look.p=lerp(look.p,0,k)}
    const y=height(me.x,me.z)+(nearest(me.x,me.z)[1]<4.2?.13:.02),f=height(me.x+Math.sin(me.a),me.z+Math.cos(me.a));rider.position.set(me.x,y,me.z);rider.rotation.y=me.a;lean.rotation.z=me.roll;lean.rotation.x=clamp(-(f-height(me.x,me.z))*.9,-.3,.3);pose(me.ped);
    const wide=camera.aspect>1,back=wide?8.2:9.6,up=wide?4:5.4;let ca=me.a,tx=me.x,tz=me.z,ty=y+1.9,B=back,U=up;
    if(near&&!auto&&Math.abs(me.v)<2){const g=gyms[near],a=Math.atan2(g.x-me.x,g.z-me.z);ca=me.a+angle(a-me.a);tx=lerp(me.x,g.x,.55);tz=lerp(me.z,g.z,.55);ty=5.4;B=wide?11:17;U=wide?5:7.5}
    if(look.y||look.p){ca+=look.y;ty+=look.p*16;U=Math.max(1.2,U-look.p*4);if(near&&!auto){tx=lerp(tx,me.x,Math.min(1,Math.abs(look.y)));tz=lerp(tz,me.z,Math.min(1,Math.abs(look.y)))}}
    const cx=me.x-Math.sin(ca)*B,cz=me.z-Math.cos(ca)*B,want=[cx,Math.max(y+U,height(cx,cz)+1.6),cz,tx+Math.sin(ca)*(near?0:5),ty,tz+Math.cos(ca)*(near?0:5)];
    if(!cam||snap)cam=want;else{const k=1-Math.exp(-dt*(look.hold?14:3));cam=cam.map((c,i)=>lerp(c,want[i],k))}camera.position.set(cam[0],cam[1],cam[2]);camera.lookAt(cam[3],cam[4],cam[5]);
    sun.position.set(me.x+22,40,me.z+16);sun.target.position.set(me.x,0,me.z)};
  const deco=dt=>{time+=dt;fs?.tick(dt,me,camera);loot(dt);for(const v of ORDER){const b=badges[v];b.show=lerp(b.show,b.p,1-Math.exp(-dt*2));const y=b.y+(still?0:Math.sin(time*1.4+b.y)*.18);b.g.position.y=y;if(near===v||still){const e=angle(gyms[v].rot+(still?0:Math.sin(time*.9)*.35)-b.g.rotation.y);b.g.rotation.y+=e*Math.min(1,dt*4)}else b.g.rotation.y+=dt*(b.p>=100?1.1:.45);const c=y-2.5+5*(b.p>=100&&b.show>99.5?1.2:b.show/100);b.up.constant=c;b.down.constant=-c}
    if(!still)for(const c of clouds){c.position.x+=dt*.7;if(c.position.x>150)c.position.x=-100}};
  const size=()=>{const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?66:52;camera.updateProjectionMatrix()};
  const frame=t=>{raf=requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||.016);last=t;step(dt);deco(dt);place(dt);renderer.render(scene,camera)};
  const vis=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;keys.clear();joy.x=joy.y=0}else if(on&&!raf){last=performance.now();raf=requestAnimationFrame(frame)}};let on=false;
  return{
    start(){if(on)return;on=true;still=matchMedia('(prefers-reduced-motion:reduce)').matches;size();addEventListener('resize',size);addEventListener('keydown',kd);addEventListener('keyup',ku);addEventListener('blur',blur);document.addEventListener('visibilitychange',vis);place(0,true);last=performance.now();raf=requestAnimationFrame(frame);onNear(near)},
    stop(){on=false;cancelAnimationFrame(raf);raf=0;keys.clear();joy.x=joy.y=0;me.v=0;if(auto)setAuto(null);removeEventListener('resize',size);removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('blur',blur);document.removeEventListener('visibilitychange',vis)},
    input(x,y){joy.x=x;joy.y=y},goTo(v){setAuto(v)},setProgress(v,p){badges[v].p=p},get near(){return near},poke(){fs?.poke()},look(dx,dy){look.hold=true;look.t=0;look.y=angle(look.y-dx);look.p=clamp(look.p+dy,-.25,1)},lookEnd(){look.hold=false;look.t=0},renderer,dark,
    /* 測試用：直接跳到某一格畫面 */
    debug:{me,gyms,drops,drop,gift:(x,z)=>fs?.gift?.(x,z),off:(x,z)=>nearest(x,z)[1],run(sec,snap){for(let k=0;k<sec*30;k++){step(1/30);deco(1/30);place(1/30)}if(snap)place(0,true);renderer.render(scene,camera)},info:()=>renderer.info.render}
  };
}
