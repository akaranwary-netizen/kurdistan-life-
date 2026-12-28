import * as T from 'three';
import { clamp } from './world.js';
const paint=(color,metalness=.2,roughness=.48)=>new T.MeshStandardMaterial({color,metalness,roughness});
const black=paint(0x171c1e,0,.88),glass=paint(0x31414a,.32,.2),chrome=paint(0xc6d1d9,.68,.3),tyre=paint(0x161718,0,.98),headlight=new T.MeshStandardMaterial({color:0xe5f3ff,emissive:0x9cbdcc,emissiveIntensity:.3}),taillight=new T.MeshStandardMaterial({color:0xa92a26,emissive:0x8a1212,emissiveIntensity:.25});
const boxGeo=new T.BoxGeometry(1,1,1),wheelGeo=new T.CylinderGeometry(.35,.35,.23,18),rimGeo=new T.CylinderGeometry(.22,.22,.024,12);
function box(w,h,d,x,y,z,mat,group){const m=new T.Mesh(boxGeo,mat);m.scale.set(w,h,d);m.position.set(x,y,z);group.add(m);return m}
function slopedCabin(){const v=[-.81,0,-1.25,.81,0,-1.25,.81,0,1.25,-.81,0,1.25,-.66,.62,-.68,.66,.62,-.68,.66,.62,.72,-.66,.62,.72];const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex([0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7,4,5,6,4,6,7]);g.computeVertexNormals();return g}
const cabinGeo=slopedCabin();
let shadowMap;function getShadow(){if(shadowMap)return shadowMap;const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,14,64,64,62);g.addColorStop(0,'rgba(7,10,9,.60)');g.addColorStop(.5,'rgba(7,10,9,.45)');g.addColorStop(1,'rgba(7,10,9,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);shadowMap=new T.CanvasTexture(c);return shadowMap}
export function makeCar(color=0x316b9b,detail=true){
 const group=new T.Group(),body=new T.Group();group.add(body);const m=paint(color,.42,.35);
 // Local -Z is the front. A compact original four-door saloon, not a licensed model.
 box(1.86,.44,4.36,0,.62,0,m,body);box(1.91,.22,4.43,0,.39,0,m,body);
 box(1.84,.12,1.22,0,.9,-1.52,m,body);box(1.8,.12,.83,0,.91,1.7,m,body);const cab=new T.Mesh(cabinGeo,glass);cab.material.side=T.DoubleSide;cab.position.set(0,.94,.18);body.add(cab);box(1.36,.085,1.45,0,1.59,.18,m,body);
 box(1.72,.2,.13,0,.48,-2.23,black,body);box(1.75,.2,.13,0,.48,2.23,black,body);box(.55,.21,.055,0,.69,-2.19,black,body);box(.37,.105,.045,0,.58,2.31,chrome,body);
 const wheels=[];for(const side of [-1,1]){for(const z of [-1.39,1.35]){const pivot=new T.Group();pivot.position.set(side*.96,.36,z);group.add(pivot);const wheel=new T.Mesh(wheelGeo,tyre);wheel.rotation.z=Math.PI/2;pivot.add(wheel);if(detail){const rim=new T.Mesh(rimGeo,chrome);rim.rotation.z=Math.PI/2;rim.position.x=side*.126;pivot.add(rim)}wheels.push(pivot)}
 box(.51,.15,.075,side*.6,.79,-2.2,headlight,body);box(.53,.16,.074,side*.6,.78,2.2,taillight,body);if(detail){box(.22,.12,.3,side*.97,1.14,-.7,m,body);box(.03,.07,.27,side*.935,.94,.25,chrome,body);box(.031,.07,.26,side*.935,.94,1.04,chrome,body);box(.035,.49,.09,side*.75,1.19,.17,m,body)}}
 const shadow=new T.Mesh(new T.PlaneGeometry(2.6,5.2),new T.MeshBasicMaterial({map:getShadow(),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.075;group.add(shadow);group.userData={wheels,body,taillight};return group
}

export function detailedCar(template,color,detail=true,length=4.67,preservePaint=false){
 if(!template)return makeCar(color,detail);
 const group=new T.Group(),root=template.clone(true),body=new T.Group();
 group.add(body);body.add(root);
 // The CC0 GLB faces +Z; our simulator faces -Z.
 root.rotation.y=Math.PI;
 let box=new T.Box3().setFromObject(root),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 const scale=length/size.z;root.scale.setScalar(scale);root.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
 const materialCache=new Map();root.traverse(o=>{if(o.isMesh){
  const old=o.material;let m=materialCache.get(old);if(!m){m=old.clone();if(!preservePaint)m.color.set(detail?0xffffff:color);m.envMapIntensity=detail?1.18:.95;m.roughness=Math.max(.50,Math.min(1,m.roughness??1));m.metalness=m.metalness??.4;materialCache.set(old,m)}
  o.material=m;o.castShadow=true;o.receiveShadow=true
 }});
 const steer=[root.getObjectByName('FrontLeftSteer'),root.getObjectByName('FrontRightSteer')].filter(Boolean);
 const wheels=['FrontLeftWheel','FrontRightWheel','RearLeftWheel','RearRightWheel'].map(n=>root.getObjectByName(n)).filter(Boolean);
 const shadow=new T.Mesh(new T.PlaneGeometry(3.45,length+1.0),new T.MeshBasicMaterial({map:getShadow(),transparent:true,opacity:.95,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.091;group.add(shadow);
 group.userData={body,wheels,steer,detailed:true};
 return group;
}
function animateWheels(model,dt,speed,steer=0){const d=model.userData;
 if(d.detailed){for(const pivot of d.steer)pivot.rotation.y=-steer*.44;for(const wheel of d.wheels)wheel.rotation.x+=speed*dt/.34;}
 else for(const [i,w] of d.wheels.entries()) if(i%2===0)w.rotation.y=-steer*.42;
}

export class Driving {
 constructor(city){this.city=city;this.vehicles=[{key:"saloon",asset:city.assets.car,length:4.67,rigged:true},{key:"suv",asset:city.assets.playerSUV||city.assets.suv,length:4.7},{key:"pickup",asset:city.assets.pickup,length:5.2},{key:"executive",asset:city.assets.executive,length:4.8}].filter((v,i)=>i===0||v.asset);this.vehicleIndex=0;this.vehicleModels=new Map();this.model=detailedCar(city.assets.car,0x326a91,true);this.vehicleModels.set(0,this.model);city.scene.add(this.model);this.fuel=100;this.money=250000;this.distance=0;this.reset()}
 switchVehicle(index){index=((index%this.vehicles.length)+this.vehicles.length)%this.vehicles.length;if(index===this.vehicleIndex)return;this.city.scene.remove(this.model);const v=this.vehicles[index];if(!this.vehicleModels.has(index))this.vehicleModels.set(index,detailedCar(v.asset,0xffffff,true,v.length,!v.rigged));this.vehicleIndex=index;this.model=this.vehicleModels.get(index);this.city.scene.add(this.model);this.speed=0;this.steer=0;this.accel=0;this.model.userData.body.rotation.set(0,0,0);this.sync()}
 reset(){Object.assign(this,{x:this.city.spawn.x,z:this.city.spawn.z,h:this.city.spawn.h,speed:0,steer:0,accel:0});this.sync()}
 sync(){const city=this.city,h=this.h;this.model.position.set(this.x,city.roadY(this.x,this.z,h),this.z);this.model.rotation.y=-h;const a=city.driveGround(this.x+Math.sin(h)*1.7,this.z-Math.cos(h)*1.7,h),b=city.driveGround(this.x-Math.sin(h)*1.7,this.z+Math.cos(h)*1.7,h);this.model.rotation.x=0;this.model.rotation.z=0;this.model.rotateX(Math.atan2(a-b,3.4));}
 step(dt,input,traffic){const forward=input.gas?1:0,back=input.brake?1:0,steer=(input.right?1:0)-(input.left?1:0);this.steer+=(steer-this.steer)*Math.min(1,dt*7);const old=this.speed;let a=-this.speed*.17;if(forward&&this.fuel>0)a+=this.speed<0?10:7.8*Math.max(.2,1-this.speed/50);if(back)a+=this.speed>1?-15:-4.7;if(!forward&&!back&&Math.abs(this.speed)<.2)this.speed=0;else this.speed=clamp(this.speed+a*dt,-8.5,46);if(back&&old>0&&this.speed<0)this.speed=0;if(forward&&old<0&&this.speed>0)this.speed=0;const road=this.city.nearest(this.x,this.z,30),off=!road||road.d>road.s.w/2+.7;if(off)this.speed*=Math.pow(.58,dt);this.h+=this.steer*Math.atan(Math.abs(this.speed)*.075)*Math.sign(this.speed)*dt*1.58;
 let nx=this.x+Math.sin(this.h)*this.speed*dt,nz=this.z-Math.cos(this.h)*this.speed*dt;const bounds=this.city.bounds,collision=this.city.collides(nx,nz,1.05)||this.city.wallCollision(this.x,this.z,nx,nz,this.h)||nx<bounds[0]+5||nx>bounds[2]-5||nz<bounds[1]+5||nz>bounds[3]-5||traffic.some(t=>Math.hypot(t.x-nx,t.z-nz)<2.7 && Math.hypot(t.x-this.x,t.z-this.z)>Math.hypot(t.x-nx,t.z-nz));
 if(collision){this.speed*=-.16}else{this.distance+=Math.hypot(nx-this.x,nz-this.z);this.x=nx;this.z=nz}
 this.fuel=Math.max(0,this.fuel-Math.abs(this.speed)*dt*.0023);this.sync();this.model.userData.body.rotation.z=-this.steer*Math.min(.07,Math.abs(this.speed)*.0035);this.model.userData.body.rotation.x=clamp(-a*.006,-.045,.05);animateWheels(this.model,dt,this.speed,this.steer);this.accel=a;
 return collision;
 }
}
export class Traffic{
 constructor(city,n=12){this.city=city;this.list=[];this.parked=[];this.makeParked();for(let i=0;i<n;i++){const opts=[{model:city.assets.traffic||city.assets.car,len:4.67,paint:false},{model:city.assets.suv,len:4.7,paint:true},{model:city.assets.pickup,len:5.2,paint:true},{model:city.assets.executive,len:4.8,paint:true}];const spec=opts[i%opts.length];const car=detailedCar(spec.model||city.assets.traffic||city.assets.car,[0xf8f8f8,0x969fa8,0xb25855,0x6c9299,0x575b60,0xc9bbab][i%6],false,spec.len,spec.paint);city.scene.add(car);const t={group:car,x:0,z:0,h:0,v:5+Math.random()*5,route:[],idx:0,offset:0,seed:i};this.list.push(t);this.reroute(t,true)}}
 makeParked(){
  const city=this.city,l=city.data.landmark||(city.data.district==='salim'?{x:0,z:0}:null);if(!l||!city.assets.suv&&!city.assets.pickup&&!city.assets.executive)return;
  const models=[[city.assets.suv,4.7],[city.assets.pickup,5.2],[city.assets.executive,4.8]].filter(a=>a[0]);if(!models.length)return;
  const options=city.segments.filter(s=>s.length>16&&!s.big&&['residential','service','unclassified','living_street'].includes(s.type)).sort((a,b)=>Math.hypot(a.a[0]-l.x,a.a[1]-l.z)-Math.hypot(b.a[0]-l.x,b.a[1]-l.z));
  for(const s of options){if(this.parked.length>=34)break;
   const dx=(s.b[0]-s.a[0])/s.length,dz=(s.b[1]-s.a[1])/s.length,heading=Math.atan2(dx,-dz);
   for(const side of [-1,1]){
    if(this.parked.length>=34)break;const t=s.length*.52,off=side*(s.w/2+3.25),x=s.a[0]+dx*t-dz*off,z=s.a[1]+dz*t+dx*off;
    if(Math.hypot(x-l.x,z-l.z)<55||Math.hypot(x-l.x,z-l.z)>490||this.parked.some(p=>Math.hypot(p.x-x,p.z-z)<8)||city.vegetation?.some(p=>Math.hypot(p.x-x,p.z-z)<3.1))continue;
    let safe=true;for(const u of [-2.45,0,2.45]){const px=x+dx*u,pz=z+dz*u,n=city.nearest(px,pz,15);
     if(!n||n.d<n.s.w/2+1.65||city.collides(px,pz,1.15)){safe=false;break}}
    if(!safe)continue;
    const [asset,len]=models[this.parked.length%models.length],car=detailedCar(asset,0xffffff,false,len,true);
    car.position.set(x,city.heightAt(x,z)+.10,z);car.rotation.y=-heading+(side===-1?Math.PI:0);car.rotateX(Math.atan2(city.heightAt(x+dx*1.7,z+dz*1.7)-city.heightAt(x-dx*1.7,z-dz*1.7),3.4));
    city.scene.add(car);this.parked.push({x,z,group:car});
   }
  }
  for(const p of (city.kanariParking||city.salimParking||[]).slice(0,18)){
   if(this.parked.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<6))continue;
   const [asset,len]=models[this.parked.length%models.length],paint=[0xf4f4f1,0xe6e7e6,0xd2d5d8,0xeee7ce,0x55565a,0xffffff][this.parked.length%6],car=detailedCar(asset,paint,false,len,true);
   car.position.set(p.x,city.heightAt(p.x,p.z)+.12,p.z);car.rotation.y=-p.h;city.scene.add(car);this.parked.push({x:p.x,z:p.z,group:car});
   if(city.kanariStats)city.kanariStats.parking++;if(city.salimStats)city.salimStats.parking++;
  }
  city.parkedCount=this.parked.length;
 }
 reroute(t,initial=false){const nodes=this.city.nodes;let start=initial?this.city.node(this.city.bigSegments[Math.floor(Math.random()*this.city.bigSegments.length)].a):this.city.nearestNode(t.x,t.z);if(initial&&t.seed<5){const spawn=this.city.spawn,candidates=this.city.segments.filter(s=>s.length>17&&(s.big||s.id==="734010292")&&Math.hypot(s.a[0]-spawn.x,s.a[1]-spawn.z)>75&&Math.hypot(s.a[0]-spawn.x,s.a[1]-spawn.z)<180).sort((a,b)=>Math.hypot(a.a[0]-spawn.x,a.a[1]-spawn.z)-Math.hypot(b.a[0]-spawn.x,b.a[1]-spawn.z));if(candidates.length)start=this.city.node(candidates[Math.min(t.seed*2,candidates.length-1)].a)}for(let k=0;k<14;k++){const end=this.city.node(this.city.bigSegments[Math.floor(Math.random()*this.city.bigSegments.length)].b);const route=this.city.route(start,end);if(route.length>3){t.route=route;t.idx=1;t.x=route[0][0];t.z=route[0][1];if(initial)t.offset=Math.random()*.9;t.group.visible=true;return}}t.group.visible=false;t.route=[];t.x=99999;t.z=99999}
 step(dt,player){for(const t of this.list){if(!t.route.length)continue;let a=t.route[t.idx-1],b=t.route[t.idx];const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),h=Math.atan2(dx,-dz);if(l<.1){if(++t.idx>=t.route.length)this.reroute(t);continue}const progress=clamp(((t.x-a[0])*dx+(t.z-a[1])*dz)/l,0,l);const nx=a[0]+dx/l*Math.min(l,progress+t.v*dt),nz=a[1]+dz/l*Math.min(l,progress+t.v*dt);const rightX=Math.cos(h)*1.4,rightZ=Math.sin(h)*1.4;const close=Math.hypot(player.x-(nx+rightX),player.z-(nz+rightZ));if(close>4.2){t.x=nx;t.z=nz;}t.group.position.set(t.x+rightX,this.city.roadY(t.x+rightX,t.z+rightZ,h),t.z+rightZ);t.group.rotation.set(0,-h,0);t.group.rotateX(Math.atan2(this.city.driveGround(t.x+Math.sin(h)*1.7,t.z-Math.cos(h)*1.7,h)-this.city.driveGround(t.x-Math.sin(h)*1.7,t.z+Math.cos(h)*1.7,h),3.4));animateWheels(t.group,dt,close>4.2?t.v:0,0);t.h=h;if(progress>l-.25){if(++t.idx>=t.route.length)this.reroute(t)}}}
 updateVisual(camera,quality){
  const parkedRadius=quality===2?380:quality===1?260:185,movingRadius=quality===2?550:quality===1?370:270;
  for(const t of this.parked)t.group.visible=Math.hypot(t.x-camera.position.x,t.z-camera.position.z)<parkedRadius;
  for(const t of this.list)t.group.visible=t.route.length>0&&Math.hypot(t.x-camera.position.x,t.z-camera.position.z)<movingRadius;
 }
 get cars(){return this.list.filter(t=>t.route.length).map(t=>({x:t.group.position.x,z:t.group.position.z})).concat(this.parked.map(t=>({x:t.x,z:t.z})))}
}
