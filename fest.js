/* 節慶彩蛋（建模世界）。kind：xmas 聖誕、ny 跨年、lny 春節、yuan 元宵。用不到的日子不會載入這個檔案。
   回傳 {tick(dt,me,camera), poke()}；poke 是玩家點天空時的額外驚喜。 */
import {Group,Mesh,InstancedMesh,Object3D,Color,Vector3,BoxGeometry,SphereGeometry,ConeGeometry,CylinderGeometry,MeshBasicMaterial} from './three.js';
export function festival(kind,{scene,add,mat,posts,spot,still,onGift=()=>{}}){
  const R=(a,b)=>a+Math.random()*(b-a),o=new Object3D(),dir=new Vector3(),side=new Vector3(),up=new Vector3(0,1,0),box=new BoxGeometry(1,1,1);let time=0,poked=-9,next=2.5,C=null,M=null;
  const cloud=(n,geo,m)=>{const a=new InstancedMesh(geo,m,n);a.frustumCulled=false;scene.add(a);return a};
  const put=(a,i,x,y,z,s,r=0)=>{o.position.set(x,y,z);o.rotation.set(r,r*.7,0);o.scale.setScalar(s);o.updateMatrix();a.setMatrixAt(i,o.matrix)};
  const ahead=(d,s,y)=>{C.getWorldDirection(dir);dir.y=0;dir.normalize();side.crossVectors(dir,up);return new Vector3(M.x+dir.x*d+side.x*s,y,M.z+dir.z*d+side.z*s)};
  const jobs=[];

  /* 煙火：每朵是一團小方塊，炸開、下墜、變小 */
  const PAL={ny:['#ffd35c','#ff7a8a','#7fd4ff','#b79bff','#8ff0b0'],lny:['#ff5a4e','#ffd35c','#ff9f43']};
  const fire=()=>{if(jobs.length>5)return;const n=64,c=(PAL[kind]||PAL.ny),col=c[Math.random()*c.length|0],p=ahead(R(34,48),R(-9,9),R(11,17)),a=cloud(n,box,new MeshBasicMaterial({color:col,fog:false})),v=[...Array(n)].map((_,i)=>{const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),t=i*2.4;return[Math.cos(t)*r,y,Math.sin(t)*r]}),s=R(5.5,8);let t=0;
    jobs.push(dt=>{t+=dt;const e=1-Math.exp(-t*3.2);v.forEach((q,i)=>put(a,i,p.x+q[0]*s*e,p.y+q[1]*s*e-t*t*1.5,p.z+q[2]*s*e,.34*Math.max(0,1-t/2.1)));a.instanceMatrix.needsUpdate=true;if(t>2.1){scene.remove(a);a.dispose();a.material.dispose();return true}})};

  /* 雪橇：兩隻馴鹿拉著，飛過前方的天空，沿路掉禮物 */
  const sleigh=()=>{if(jobs.some(j=>j.sl))return;const g=new Group(),red=mat('#d8433b'),wh=mat('#ffffff'),br=mat('#a8744a'),dk=mat('#5b3f33'),go=mat('#e2bd6b',{metalness:.35,roughness:.4}),sk=mat('#f0c3a0'),q=(p,w,h,d,m,x,y,z)=>{const b=add(p,new BoxGeometry(w,h,d),m,x,y,z,false);return b};
    q(g,2.4,.8,1.3,red,0,.6,0);q(g,.3,1.5,1.3,red,-1.2,1,0);for(const k of[-.5,.5]){q(g,3,.12,.14,go,.1,-.1,k);q(g,.12,.4,.12,go,-.7,.1,k);q(g,.12,.4,.12,go,.8,.1,k)}
    q(g,.9,1,.9,red,-.1,1.4,0);q(g,.95,.18,.95,wh,-.1,1.05,0);q(g,.55,.5,.55,sk,-.05,2.15,0);q(g,.35,.42,.6,wh,.18,1.95,0);q(g,.65,.16,.65,wh,-.05,2.45,0);q(g,.5,.4,.5,red,-.1,2.7,0);q(g,.24,.24,.24,wh,-.35,2.95,0);q(g,.9,.8,1,mat('#4fae72'),-.8,1.5,0);
    const legs=[];for(const[i,x]of[[0,3.6],[1,6]]){q(g,1.5,.7,.6,br,x,1,0);q(g,.35,.9,.35,br,x+.7,1.5,0);q(g,.8,.45,.42,br,x+1,2,0);q(g,.2,.2,.2,i?mat('#ff3b30',{emissive:'#ff3b30',emissiveIntensity:.9}):dk,x+1.45,2.02,0);for(const k of[-.16,.16]){q(g,.1,.7,.1,dk,x+.8,2.5,k*1.6);q(g,.4,.1,.1,dk,x+.95,2.7,k*1.6)}for(const[a,b]of[[-.55,-.2],[-.55,.2],[.5,-.2],[.5,.2]])legs.push([q(g,.16,.8,.16,dk,x+a,.4,b),a*3+b*6+i])}
    for(const k of[-.3,.3])q(g,5.2,.05,.05,go,3.6,1.1,k);g.scale.setScalar(1.15);scene.add(g);let t=0,drop=0;
    const job=dt=>{t+=dt;const s=-24+t*4,p=ahead(30,s,6.6+Math.sin(t*1.6)*.5);g.position.copy(p);g.rotation.y=Math.atan2(-side.z,side.x);g.rotation.z=Math.sin(t*1.6+1.2)*.07;for(const[l,f]of legs)l.rotation.z=Math.sin(t*9+f)*.5;if((drop-=dt)<0&&Math.abs(s)<13){drop=1.1;gift(p.x,p.y-.4,p.z)}if(s>24){scene.remove(g);return true}};job.sl=true;jobs.push(job)};
  const gift=(x,y,z)=>{const g=new Group(),c=['#d8433b','#4fae72','#5a8fd8','#e2bd6b'][Math.random()*4|0];add(g,new BoxGeometry(.8,.8,.8),mat(c),0,0,0,false);add(g,new BoxGeometry(.84,.84,.18),mat('#fffaf2'),0,0,0,false);add(g,new BoxGeometry(.18,.84,.84),mat('#fffaf2'),0,0,0,false);scene.add(g);let t=0,vy=0;const f=spot(x,z)+.4;jobs.push(dt=>{t+=dt;vy-=7*dt;y+=vy*dt;if(y<f){y=f;vy=Math.abs(vy)>1?-vy*.35:0}g.position.set(x,y,z);g.rotation.y+=dt*(y>f?3:0);if(M&&t>.6&&Math.hypot(x-M.x,z-M.z)<2.3){scene.remove(g);onGift(x,y,z);return true}if(t>60){scene.remove(g);return true}})};

  let flakes=null,lamps=null;
  if(kind==='xmas'){
    const n=240;flakes={a:cloud(n,box,new MeshBasicMaterial({color:'#ffffff'})),p:[...Array(n)].map(()=>[R(-22,22),R(0,16),R(-22,22),R(.07,.15),R(0,6)])};
    /* 起點旁的聖誕樹 */
    const t=posts.tree,g=new Group();g.position.set(t.x,t.y,t.z);scene.add(g);add(g,new CylinderGeometry(.35,.45,1.4,8),mat('#8a5b45'),0,.7,0);[[2.3,2.6,2.4],[1.8,2.3,4],[1.25,2,5.4]].forEach(([r,h,y])=>add(g,new ConeGeometry(r,h,9),mat('#3f8f62'),0,y,0));
    const cs=['#d8433b','#ffd35c','#5a8fd8','#ffffff'];for(let i=0;i<26;i++){const k=i/26,y=1.6+k*4.4,r=2.15*(1-k)+.28,a=i*2.2;add(g,new SphereGeometry(.15,8,6),mat(cs[i%4],{emissive:cs[i%4],emissiveIntensity:.35}),Math.cos(a)*r,y,Math.sin(a)*r,false)}
    const s=mat('#ffd35c',{emissive:'#ffc22e',emissiveIntensity:.8});add(g,new BoxGeometry(.5,.5,.2),s,0,6.7,0).rotation.z=.785;add(g,new BoxGeometry(.5,.5,.2),s,0,6.7,0);
    [['#d8433b',1.9,1],['#5a8fd8',2.6,.2],['#e2bd6b',-1.9,1.4]].forEach(([c,x,z])=>{add(g,new BoxGeometry(.8,.7,.8),mat(c),x,.35,z);add(g,new BoxGeometry(.83,.73,.16),mat('#fffaf2'),x,.35,z,false)})}
  if(kind==='lny'){const red=mat('#e0382e',{emissive:'#ff5a3c',emissiveIntensity:.45,flatShading:false}),gold=mat('#e2bd6b',{metalness:.35,roughness:.4});for(const p of posts.lamps)for(const k of[-1,1]){const g=new Group();g.position.set(p.x+p.tx*.75*k,p.y-.75,p.z+p.tz*.75*k);scene.add(g);add(g,new SphereGeometry(.48,12,8).scale(1,.8,1),red,0,0,0);add(g,new CylinderGeometry(.22,.22,.12,8),gold,0,.4,0,false);add(g,new CylinderGeometry(.22,.22,.12,8),gold,0,-.4,0,false);add(g,new BoxGeometry(.08,.5,.08),gold,0,-.7,0,false);add(g,new CylinderGeometry(.03,.03,.5,5),gold,0,.65,0,false)}}
  if(kind==='yuan'){const n=70;lamps={a:cloud(n,new CylinderGeometry(.5,.38,1,8),new MeshBasicMaterial({color:'#ffb347',fog:false})),p:[...Array(n)].map(()=>[R(-34,34),R(0,20),R(-34,34),R(.45,.95),R(0,6)])}}
  const wrap=(v,c,w)=>c+((v-c+w)%(2*w)+2*w)%(2*w)-w;
  return{
    tick(dt,me,cam){C=cam;M=me;time+=dt;
      if(flakes){flakes.p.forEach((q,i)=>{if(!still())q[1]-=dt*(1.2+q[3]*6);if(q[1]<0)q[1]+=16;const x=wrap(q[0]+Math.sin(time*.7+q[4])*.8,me.x,22),y=spot(me.x,me.z)+q[1],z=wrap(q[2],me.z,22),near=Math.hypot(x-cam.position.x,y-cam.position.y,z-cam.position.z);put(flakes.a,i,x,y,z,near<5?0:q[3],q[4])});flakes.a.instanceMatrix.needsUpdate=true}
      if(lamps){lamps.p.forEach((q,i)=>{if(!still())q[1]+=dt*q[3];if(q[1]>20)q[1]=0;put(lamps.a,i,wrap(q[0]+Math.sin(time*.4+q[4]),me.x,34),1.5+q[1],wrap(q[2],me.z,34),q[3])});lamps.a.instanceMatrix.needsUpdate=true}
      if(!still()&&(next-=dt)<0){if(kind==='xmas'){sleigh();next=38}else if(kind==='yuan')next=1e9;else{fire();next=kind==='ny'?R(.7,1.7):R(2.5,5)}}
      for(let i=jobs.length-1;i>=0;i--)if(jobs[i](dt))jobs.splice(i,1)},
    gift(x,z){gift(x,spot(x,z)+.4,z)},
    poke(){if(!C)return;if(kind==='xmas'){if(jobs.some(j=>j.sl)){if(time-poked<4)return;poked=time;const p=ahead(R(9,14),R(-3,3),9);gift(p.x,p.y,p.z)}else sleigh()}else{fire();setTimeout(fire,220);setTimeout(fire,480)}}};
}
