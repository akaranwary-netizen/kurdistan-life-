import * as T from 'three';

// Salim Street: a separate central-city district using real OSM centre lines,
// OSM/Overture footprints and the user's 2020/2023 street reference photographs.
const northTunnel=['318903171','318903170','828824380','828824378','318903172'];
const southTunnel=['318903166','318903165','318903167'];
const northMain=['51997135','1530924611','301466738'];
const southMain=['318903164','318903169'];
const CUT_START=-353.6,CUT_END=51.3,DEPTH=5.5,PORTAL_W=-191,PORTAL_E=-132.8;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const hsh=s=>{let i=2166136261;for(const c of String(s))i=Math.imul(i^c.charCodeAt(0),16777619);return i>>>0};
function line(roads,ids){return roads.filter(r=>ids.includes(r[5])).flatMap(r=>r[4].slice(1).map((b,i)=>[r[4][i],b]))}
function zAt(segments,x,allowNear=false){let best=null,gap=Infinity;for(const [a,b] of segments){if(Math.abs(a[0]-b[0])<.03)continue;const t=(x-a[0])/(b[0]-a[0]);if(t>=0&&t<=1)return a[1]+(b[1]-a[1])*t;const u=clamp(t,0,1),g=Math.abs(x-(a[0]+(b[0]-a[0])*u));if(g<gap){gap=g;best=a[1]+(b[1]-a[1])*u}}return allowNear&&gap<6?best:null}
function section(n,s,x,near=false){const a=zAt(n,x,near),b=zAt(s,x,near);if(a===null||b===null)return null;const lo=Math.min(a,b),hi=Math.max(a,b);return {x,n:lo,s:hi,m:(lo+hi)/2,half:(hi-lo)/2+4.05}}
function cutAt(data,x){const c=data?.terrain?.salimCut;if(!c||x<c[0][0]||x>c.at(-1)[0])return null;for(let i=1;i<c.length;i++){const a=c[i-1],b=c[i];if(x<=b[0]){const t=(x-a[0])/(b[0]-a[0]);return {m:a[1]+(b[1]-a[1])*t,half:a[2]+(b[2]-a[2])*t}}}return null}
export function tunnelDepth(x){return DEPTH*smooth((x-CUT_START)/105)*smooth((CUT_END-x)/108)}
export function salimDepthAt(city,x,z,heading){
 if(city.data.district!=='salim')return 0;
 const c=cutAt(city.data,x);if(!c||Math.abs(z-c.m)>c.half+.08)return 0;
 // Keep vehicles crossing the mapped bridge at street level. On the two
 // longitudinal through lanes, vehicles follow the depressed road profile.
 if(Number.isFinite(heading)&&x>PORTAL_W-2&&x<PORTAL_E+2&&Math.abs(Math.sin(heading)*.95-Math.cos(heading)*.30)<.55)return 0;
 return tunnelDepth(x)
}
export function salimWallCollision(city,x,z,nx,nz,heading){
 if(city.data.district!=='salim')return false;
 const a=cutAt(city.data,x),b=cutAt(city.data,nx);
 if(!a||!b||tunnelDepth(nx)<.55)return false;
 const onBridge=nx>=PORTAL_W-2&&nx<=PORTAL_E+2&&Math.abs(Math.sin(heading)*.95-Math.cos(heading)*.30)<.55;
 if(onBridge)return false;
 const old=Math.abs(z-a.m),next=Math.abs(nz-b.m);
 // Prevent driving through the retaining wall when entering/leaving a ramp.
 return (old<a.half-.8&&next>b.half-.8)||(old>a.half+.65&&next<b.half+.65);
}
const styles={
 palace:{h:29.5,f:9,wall:0xb5a892,trim:0xe4ddc7,glass:0x50666a,accent:0x74624f,sign:'SLEMANI PALACE  •  سلێمانی پاڵاس'},
 palaceWing:{h:7.4,f:2,wall:0xc6baa5,trim:0xe1d6bf,glass:0x47585a,accent:0x74675f},
 qaiwan:{h:12.8,f:3,wall:0x43616c,trim:0xa8b5b6,glass:0x244c65,accent:0x763e36,sign:'QAIWAN TOWER'},
 qaiwanPodium:{h:13.2,f:3,wall:0x5b5653,trim:0xc3c6c1,glass:0x2f5971,accent:0x924f43},
 rotana:{h:36,f:12,wall:0xd4c8b3,trim:0xece5d8,glass:0x52646c,accent:0x928575,sign:'SLEMANI ROTANA'},
 hotel:{h:30.5,f:9,wall:0xcfbba0,trim:0xe4d5bd,glass:0x576a72,accent:0x9b8166},
 ramada:{h:41.6,f:13,wall:0xb8a18a,trim:0xe3d4bf,glass:0x52636c,accent:0x955b46,sign:'RAMADA'},
 citystar:{h:48,f:15,wall:0xe5e2dd,trim:0xf1eee4,glass:0x236882,accent:0x34677c,sign:'CITY STAR MALL'},
 citystarPodium:{h:15.5,f:5,wall:0xe1ded4,trim:0xc5d2d6,glass:0x2e7790,accent:0x406773},
 london:{h:24,f:7,wall:0x9e9792,trim:0xcac3b9,glass:0x3d525e,accent:0xa7443e,sign:'LONDON'},
 zarya:{h:20,f:6,wall:0xb6b1a7,trim:0xd7d0c4,glass:0x343f51,accent:0x464c55,sign:'TALARY ZARYA'},
 mihrako:{h:22,f:6,wall:0xb7a895,trim:0xdac8ad,glass:0x3e626d,accent:0x9a654a,sign:'MIHRAKO HOTEL'},
 curved:{h:19,f:5,wall:0xe5dfd2,trim:0xece7dc,glass:0x3d8699,accent:0xb6533f},
 library:{h:7.5,f:2,wall:0xc8b8a0,trim:0xe7d9c0,glass:0x4c666b,accent:0x8c775d,sign:'کتێبخانەی گشتی سلێمانی'},
 mall:{h:15,f:4,wall:0xb9a58b,trim:0xe0ccb1,glass:0x47636a,accent:0x8f6852,sign:'سالم مۆڵ'},
 mixed:{wall:0xc9beaa,trim:0xe2d6be,glass:0x475e6a,accent:0x856d57}
};
const anchors=new Map(Object.entries({
 '1323364280':'palace','1323364282':'palaceWing','1323364279':'palaceWing',
 '1323364275':'qaiwan','1323364277':'qaiwanPodium','1323364274':'rotana','1323364278':'hotel',
 '1433033440':'ramada','1433036050':'citystar','1433036051':'citystarPodium',
 '1323364285':'london','893395150':'zarya','777726644':'mihrako',
 '1323364288':'curved','776414096':'library','893395151':'mall'
}));
function frontage(pts,roads){
 const area=pts.reduce((v,a,i)=>{const b=pts[(i+1)%pts.length];return v+a[0]*b[1]-b[0]*a[1]},0),sgn=area>=0?1:-1;
 let best=-1,score=-Infinity;
 for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<3.4)continue;
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,nx=sgn*dz/len,nz=-sgn*dx/len;
  let nearest=null;
  for(const [p,q] of roads){const vx=q[0]-p[0],vz=q[1]-p[1],t=clamp(((x-p[0])*vx+(z-p[1])*vz)/(vx*vx+vz*vz),0,1),X=p[0]+t*vx,Z=p[1]+t*vz,d=Math.hypot(X-x,Z-z);if(!nearest||d<nearest.d)nearest={d,X,Z}}
  if(!nearest||nearest.d>48||(nearest.X-x)*nx+(nearest.Z-z)*nz<1)continue;
  const s=len-1.1*nearest.d;if(s>score){score=s;best=i}
 }return best
}
export function configureSalim(data){
 if(data.district!=='salim')return data;
 const n=line(data.roads,northTunnel),s=line(data.roads,southTunnel);
 const xs=[CUT_START,CUT_END,...n.flat().map(p=>p[0]),...s.flat().map(p=>p[0])].filter(x=>x>=CUT_START&&x<=CUT_END).sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>.03);
 const cut=xs.map(x=>section(n,s,x,true)).filter(Boolean).map(p=>[p.x,p.m,p.half]);
 const main=line(data.roads,[...northMain,...southMain,...northTunnel,...southTunnel]);
 const buildings=data.buildings.map(([h,pts,id,kind,meta={}])=>{
  let style=anchors.get(id);const x=pts.reduce((sum,p)=>sum+p[0],0)/pts.length,z=pts.reduce((sum,p)=>sum+p[1],0)/pts.length;
  const close=Math.abs(z-(.31*x+12))<67&&x>-715&&x<620,front=close||style?frontage(pts,main):-1;
  if(!style&&close&&front>=0&&pts.length>=4&&Math.max(...pts.map(p=>p[0]))-Math.min(...pts.map(p=>p[0]))>5.5)style='mixed';
  if(!style)return [h,pts,id,kind,meta];
  const spec=styles[style],floors=spec.f||Math.max(2,Math.min(5,Math.round(h/3.15))),height=spec.h||Math.max(h,floors*3.15);
  return [height,pts,id,'commercial',{...meta,salimStyle:style,salimFront:front,floors,heightSource:'photo-estimate',originalHeight:h}];
 });
 return {...data,terrain:{...data.terrain,salimCut:cut},buildings};
}
export const salimWall=meta=>styles[meta?.salimStyle]?.wall;
function distSeg(s,x,z){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],t=clamp(((x-s.a[0])*dx+(z-s.a[1])*dz)/(s.length*s.length),0,1);return Math.hypot(x-s.a[0]-dx*t,z-s.a[1]-dz*t)}
const quad=(out,a,b,c,d)=>out.push(...a,...b,...c,...a,...c,...d);
function tex(draw,w=512,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function slab(city,instance,arr,x,z,y,w,h,d,c,rot=0,rz=0){arr.push({x,z,y,w,h,d,c,rot,rz})}
function polyInside(x,z,p){let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes}return yes}
export function buildSalimStreet(city,{instance,meshFrom,disk}){
 if(city.data.district!=='salim')return;
 const stats=city.salimStats={medianMetres:0,tunnelMetres:0,coveredTunnelMetres:PORTAL_E-PORTAL_W,lamps:0,trees:0,frontages:0,landmarks:0,parking:0};
 const n=line(city.data.roads,northTunnel),s=line(city.data.roads,southTunnel),a=line(city.data.roads,northMain),b=line(city.data.roads,southMain);
 const asphalt=[],wall=[],divider=[],roof=[],paint=[],median=[],walk=[],parkPath=[],island=[],rail=[],steel=[],lights=[],bollards=[],parking=[];
 const other=(x,z,pad=1)=>[...city.roadGrid.near(x,z,18)].some(s=>!s.salim&&distSeg(s,x,z)<s.w/2+pad);
 // Real two-way grade-separated road. The terrain is cut by the same section
 // profile, so vehicles/camera can descend below ground; bridge roads stay on top.
 for(let x=CUT_START;x<CUT_END;x+=2.15){const X=Math.min(CUT_END,x+2.15),p=section(n,s,x,true),q=section(n,s,X,true);if(!p||!q)continue;
  const d=tunnelDepth(x),e=tunnelDepth(X),lo=p.m-p.half,hi=p.m+p.half,L=q.m-q.half,H=q.m+q.half,yp=.22-d,yq=.22-e;
  // Two carriageways share a textured full-width base; narrow raised median.
  quad(asphalt,[x,yp,lo],[X,yq,L],[X,yq,H],[x,yp,hi]);
  for(const sign of [-1,1]){const l=p.m+sign*p.half,r=q.m+sign*q.half;
   quad(wall,[x,yp,l],[X,yq,r],[X,.55,r],[x,.55,l]);
   const edge=p.m+sign*(p.half-.30),EDGE=q.m+sign*(q.half-.30);
   quad(divider,[x,yp+.13,l],[X,yq+.13,r],[X,yq+.13,EDGE],[x,yp+.13,edge]);
  }
  quad(divider,[x,yp+.27,p.m-.28],[X,yq+.27,q.m-.28],[X,yq+.27,q.m+.28],[x,yp+.27,p.m+.28]);
  for(const sign of [-1,1])quad(divider,[x,yp,p.m+sign*.28],[X,yq,q.m+sign*.28],[X,yq+.27,q.m+sign*.28],[x,yp+.27,p.m+sign*.28]);
  // White lane markings at metre scale, interrupted at regular intervals.
  if(Math.floor((x-CUT_START)/3.6)%3===0)for(const k of ['n','s'])quad(paint,[x,yp+.025,p[k]-.045],[X,yq+.025,q[k]-.045],[X,yq+.025,q[k]+.045],[x,yp+.025,p[k]+.045]);
  if(x>=PORTAL_W-.5&&X<=PORTAL_E+.6){
   quad(roof,[x,.12,lo],[X,.12,L],[X,.12,H],[x,.12,hi]);
   // Middle wall separates the two tunnel portals.
   quad(wall,[x,yp,p.m-.25],[X,yq,q.m-.25],[X,.1,q.m-.25],[x,.1,p.m-.25]);
   quad(wall,[x,yp,p.m+.25],[X,yq,q.m+.25],[X,.1,q.m+.25],[x,.1,p.m+.25]);
   if(Math.floor((x-PORTAL_W)/7)!==Math.floor((X-PORTAL_W)/7))for(const z of [p.n,p.s])slab(city,instance,lights,x,z,-.10,1.6,.13,.37,0xffffff,Math.atan2(-.31,1));
  }
  stats.tunnelMetres+=X-x;
 }
 // Portal beams and raised parapet faces, physically visible from each ramp.
 for(const x of [PORTAL_W,PORTAL_E]){const p=section(n,s,x,true);if(!p)continue;
  const rot=Math.atan2(-1,.31);slab(city,instance,steel,x,p.m,.45,p.half*2+.6,.85,.57,0xe3ddd3,rot);
  slab(city,instance,steel,x,p.m,-2.45,.56,5.2,.66,0xb4b1a9);
 }
 const nearRoad=(x,z,pad=0)=>[...city.roadGrid.near(x,z,22)].some(s=>distSeg(s,x,z)<s.w/2+pad);
 // Photo-observed low concrete median and alternating white/yellow curb,
 // continuous outside the tunnel except at actual mapped side junctions.
 for(let x=-710;x<552;x+=3){if(x>CUT_START-1&&x<CUT_END+1)continue;
  const p=section(a,b,x),q=section(a,b,x+2.9);if(!p||!q||p.s-p.n<6||other(x,p.m,2)||other(x+2.9,q.m,2))continue;
  const w=Math.min(1.25,Math.max(.35,(p.s-p.n-7.4)*.5)),v=Math.min(1.25,Math.max(.35,(q.s-q.n-7.4)*.5));quad(median,[x,.41,p.m-w],[x+2.9,.41,q.m-v],[x+2.9,.41,q.m+v],[x,.41,p.m+w]);for(const sign of [-1,1])quad(divider,[x,.22,p.m+sign*w],[x+2.9,.22,q.m+sign*v],[x+2.9,.41,q.m+sign*v],[x,.41,p.m+sign*w]);stats.medianMetres+=2.9;
  if(x<-365){const rot=Math.atan2(-.31,1);slab(city,instance,rail,x+1.45,(p.m+q.m)/2,.83,2.9,.065,.07,0xc8c8bd,rot);for(let j=0;j<5;j++)slab(city,instance,rail,x+j*.57,p.m+(q.m-p.m)*j*.2,.62,.045,.44,.06,0xd0d1c9,rot)}
 }
 const allN=line(city.data.roads,[...northMain,...northTunnel]),allS=line(city.data.roads,[...southMain,...southTunnel]);
 // Tall split-arm boulevard streetlights and landscaped pavements.
 for(let x=-700;x<548;x+=37){
  const p=section(allN,allS,x,true);if(!p||other(x,p.m,2.2)||x>PORTAL_W-3&&x<PORTAL_E+3)continue;
  const z=p.m,y=-tunnelDepth(x),inTrench=x>CUT_START&&x<CUT_END;
  if(inTrench)continue;const rot=Math.atan2(-1,.31);
  slab(city,instance,steel,x,z,4.35,.16,8.7,.16,0x777f83);
  slab(city,instance,steel,x,z,.32,.45,.46,.45,0x97968f);
  // Each arm uses a smooth curved tube; merged boxes for luminaires.
  for(const sign of [-1,1]){
   const v=new T.Vector3(x+sign*.31*2.7,city.heightAt(x,z)+9,z-sign*.95*2.7);
   const c=new T.CatmullRomCurve3([new T.Vector3(x,city.heightAt(x,z)+6.6,z),new T.Vector3(x+sign*.31*.7,city.heightAt(x,z)+8.1,z-sign*.95*.7),v]);
   const arm=new T.Mesh(new T.TubeGeometry(c,8,.065,5,false),new T.MeshStandardMaterial({color:0x829095,metalness:.55,roughness:.55}));city.scene.add(arm);
   slab(city,instance,lights,v.x,v.z,9.02,.53,.13,.28,0xe2e9e5,rot);
  }stats.lamps++;
 }
 for(let x=-705;x<553;x+=11.6){
  const p=section(allN,allS,x,true);if(!p)continue;
  for(const side of [-1,1]){
   const outer=(side<0?p.n:p.s)+side*(x>CUT_START&&x<CUT_END?15.1:7.5);
   if(city.collides(x,outer,1.15)||nearRoad(x,outer,1.35)||other(x,outer,2.4))continue;
   if((Math.floor((x+710)/11.6)+side)%3!==0){if(city.addTree(x,outer,5.7+(hsh(x+':'+side)%30)/10,'broadleaf'))stats.trees++}
   else if(!city.collides(x-2.5,outer,1.2)&&!city.collides(x+2.5,outer,1.2))parking.push({x,z:outer,h:side<0?-1.88:1.26});
   if(x>170&&x<550&&side<0){slab(city,instance,bollards,x,outer+side*1.0,.62,.09,1.2,.09,0xad3c33);slab(city,instance,bollards,x,outer+side*1.0,.72,.105,.16,.105,0xf3e5d7)}
  }
 }
 // Actual park footprints and mapped paths; shade trees recreate the green
 // boulevard visible in the photos rather than randomly filling its open space.
 const grass=new T.MeshStandardMaterial({map:city.assets.grass||city.assets.ground||null,color:0x8c9c63,roughness:1});grass.userData.uvMetres=4;
 for(const park of city.data.parks||[]){const p=park.points,shape=new T.Shape(p.map(v=>new T.Vector2(v[0],v[1]))),g=new T.ShapeGeometry(shape),arr=g.index?g.toNonIndexed().getAttribute('position'):g.getAttribute('position'),v=[];
  for(let j=0;j<arr.count;j++)v.push(arr.getX(j),.045,arr.getY(j));meshFrom(city.scene,v,grass);g.dispose();
  const xmin=Math.min(...p.map(v=>v[0])),xmax=Math.max(...p.map(v=>v[0])),zmin=Math.min(...p.map(v=>v[1])),zmax=Math.max(...p.map(v=>v[1]));
  for(let x=xmin+7;x<xmax-3;x+=14)for(let z=zmin+8;z<zmax-4;z+=14){const X=x+(hsh(x+':'+z)%50)/10-2.5,Z=z+(hsh(z+':'+x)%50)/10-2.5;if(!polyInside(X,Z,p)||city.collides(X,Z,1.2)||nearRoad(X,Z,2.5))continue;if(city.addTree(X,Z,6+(hsh(X+':'+Z)%26)/10,'broadleaf'))stats.trees++}
 }
 for(const path of city.data.parkPaths||[])for(let i=1;i<path.length;i++){const A=path[i-1],B=path[i],dx=B[0]-A[0],dz=B[1]-A[1],len=Math.hypot(dx,dz);if(len<.2)continue;const x=(A[0]+B[0])/2,z=(A[1]+B[1])/2;if(!(city.data.parks||[]).some(p=>polyInside(x,z,p.points)))continue;const nx=-dz/len*.75,nz=dx/len*.75;quad(parkPath,[A[0]+nx,.09,A[1]+nz],[B[0]+nx,.09,B[1]+nz],[B[0]-nx,.09,B[1]-nz],[A[0]-nx,.09,A[1]-nz])}
 // Small traffic island where the mapped roundabout geometry permits it.
 disk(island,575,192,3.1,.43);disk(walk,575,192,3.35,.32);city.addTree(575,192,3.7,'broadleaf');
 const cm=new T.MeshStandardMaterial({map:city.assets.concrete||null,color:0xd8d4ca,roughness:.96});cm.userData.uvMetres=2.4;
 const rib=tex((c,w,h)=>{c.fillStyle='#aaa79f';c.fillRect(0,0,w,h);if(city.assets.concrete?.image){c.globalAlpha=.5;c.drawImage(city.assets.concrete.image,0,0,w,h);c.globalAlpha=1}for(let x=0;x<w;x+=20){c.fillStyle='#777771';c.fillRect(x,0,2,h);c.fillStyle='#c8c4bb';c.fillRect(x+2,0,3,h)}},256,128);rib.wrapS=rib.wrapT=T.RepeatWrapping;
 const wallMat=new T.MeshStandardMaterial({map:rib,color:0xe6e2d8,roughness:.96});wallMat.userData.uvMetres=1.8;
 const road=city.roadMaterial.clone();road.color.set(0xd8d7d1);road.userData.uvMetres=3.4;
 meshFrom(city.scene,asphalt,road);meshFrom(city.scene,wall,wallMat);meshFrom(city.scene,divider,cm);meshFrom(city.scene,roof,new T.MeshStandardMaterial({color:0x787973,roughness:.96}));meshFrom(city.scene,paint,new T.MeshStandardMaterial({color:0xcacbc3,roughness:.9}));meshFrom(city.scene,median,cm);meshFrom(city.scene,walk,cm);meshFrom(city.scene,parkPath,cm);meshFrom(city.scene,island,grass);
 const box=new T.BoxGeometry(1,1,1),mat=new T.MeshStandardMaterial({color:0xffffff,metalness:.25,roughness:.8});instance(city.scene,box,mat,steel);instance(city.scene,box,mat,rail);instance(city.scene,box,mat,bollards);instance(city.scene,box,new T.MeshStandardMaterial({color:0xffffff,emissive:0xece5c6,emissiveIntensity:.55,roughness:.5}),lights);
 city.salimParking=parking.slice(0,24);
 // Start westbound near the eastern roundabout (Palace and Public Park).
 const x=527,sec=section(a,b,x),seg=city.segments.find(r=>r.id==='51997135'&&Math.min(r.a[0],r.b[0])<=x&&Math.max(r.a[0],r.b[0])>=x);
 if(sec&&seg){const h=Math.atan2(seg.b[0]-seg.a[0],seg.a[1]-seg.b[1]);city.salimSpawn={x:x+Math.cos(h)*.9,z:sec.n+Math.sin(h)*.9,h};city.spawn={...city.salimSpawn}}
 // A second entry lets players test the actual ramp and covered tunnel directly.
 const p=section(n,s,30,true);if(p)city.salimTunnelSpawn={x:30,z:p.n,h:Math.atan2(-1,.31)};
}
function sign(city,label,point,width,height,heading){
 const t=tex((c,w,h)=>{c.fillStyle='#252a2b';c.fillRect(0,0,w,h);c.fillStyle='#f1e5d0';c.textAlign='center';c.textBaseline='middle';c.font='bold 64px sans-serif';c.fillText(label,w/2,h/2,w*.94)},1024,128);
 const obj=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}));obj.position.set(point.x,city.heightAt(point.x,point.z)+point.y,point.z);obj.rotation.y=heading;city.scene.add(obj)
}
function glassTexture(city,style,cols,rows){
 const spec=styles[style],c0=new T.Color(spec.glass),base='#'+c0.getHexString();
 const t=tex((c,w,h)=>{c.fillStyle=base;c.fillRect(0,0,w,h);const gradient=c.createLinearGradient(0,0,w,h);gradient.addColorStop(0,'rgba(175,211,223,.42)');gradient.addColorStop(.48,'rgba(30,54,67,.18)');gradient.addColorStop(.8,'rgba(103,162,180,.23)');gradient.addColorStop(1,'rgba(27,46,57,.28)');c.fillStyle=gradient;c.fillRect(0,0,w,h);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=i*w/cols,y=j*h/rows,W=w/cols,H=h/rows,r=hsh(i+':'+j+':'+style)%100;c.fillStyle=r<18?'rgba(202,219,216,.23)':r<44?'rgba(14,31,39,.19)':'rgba(99,150,167,.07)';c.fillRect(x+1,y+1,W-2,H-2);c.fillStyle='rgba(213,226,227,.28)';c.fillRect(x,y,1.5,H);c.fillRect(x,y,W,1.4)}
 },512,512);return t
}
export function buildSalimBuildings(city,{instance}){
 if(city.data.district!=='salim')return;
 const solids=[],glazing=[],tubes=[],steel=[],stats=city.salimStats;
 const db=city.data.places?.places||[],materials=new Map();
 const makeGlass=(style,cols=8,rows=12)=>{const key=style+cols+':'+rows;if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({map:glassTexture(city,style,cols,rows),color:0xe3eff2,roughness:.22,metalness:.48,envMapIntensity:1.1,side:T.DoubleSide}));return materials.get(key)};
 for(const [height,pts,id,kind,meta={}] of city.data.buildings){
  const style=meta.salimStyle;if(!style)continue;const spec=styles[style],f=meta.floors,fh=height/f;
  const minX=Math.min(...pts.map(p=>p[0])),maxX=Math.max(...pts.map(p=>p[0])),minZ=Math.min(...pts.map(p=>p[1])),maxZ=Math.max(...pts.map(p=>p[1])),x=(minX+maxX)/2,z=(minZ+maxZ)/2,base=city.heightAt(x,z);
  const area=pts.reduce((v,p,i)=>{const q=pts[(i+1)%pts.length];return v+p[0]*q[1]-q[0]*p[1]},0),sgn=area>=0?1:-1,landmark=style!=='mixed';if(landmark)stats.landmarks++;
  const color=style==='mixed'?[0xc6b6a0,0xd4c8b5,0xbdad95,0xb7bbb9,0xc08f74,0xddd2be][hsh(id)%6]:spec.wall;
  const glassfront=['qaiwan','qaiwanPodium','citystar','citystarPodium','curved','zarya','london','mihrako'].includes(style);
  for(let i=0;i<pts.length;i++){
   const a=pts[i],b=pts[(i+1)%pts.length],dx0=b[0]-a[0],dz0=b[1]-a[1],len=Math.hypot(dx0,dz0);if(len<2.4||(!landmark&&i!==meta.salimFront))continue;
   const dx=dx0/len,dz=dz0/len,nx=sgn*dz,nz=-sgn*dx,rot=Math.atan2(-dz,dx),front=i===meta.salimFront;if(front)stats.frontages++;
   const point=(u,off,y)=>{const X=a[0]+dx*u+nx*off,Z=a[1]+dz*u+nz*off;return{x:X,z:Z,y:base+y-city.heightAt(X,Z)}};
   const put=(arr,u,off,y,w,h,d,c)=>arr.push({...point(u,off,y),w,h,d,c,rot});
   put(solids,len/2,.04,height/2,len,height,.13,color);
   const bays=Math.max(1,Math.round(len/(style==='palace'?3.6:glassfront?4.3:3.55))),cw=len/bays;
   if(glassfront){
    // A true glass curtain-wall with varied panes rather than simple blue blocks.
    const G=new T.Mesh(new T.PlaneGeometry(len*.94,height-fh*.35),makeGlass(style,Math.max(2,Math.round(len/2.1)),Math.max(2,f*2)));
    const p=point(len/2,.18,height*.5+fh*.175);G.position.set(p.x,p.y+city.heightAt(p.x,p.z),p.z);G.rotation.y=Math.atan2(nx,nz);city.scene.add(G);
    for(let j=0;j<=bays;j++)put(solids,clamp(j*cw,.10,len-.10),.27,height/2,.18,height,.20,spec.trim);
   }
   for(let j=0;j<f;j++){
    const y=j*fh;put(solids,len/2,.18,y+fh-.10,len,.20,.28,spec.trim);
    for(let k=0;k<bays;k++){const u=(k+.5)*cw;
     if(j===0&&front){put(solids,u,.32,y+fh*.44,cw*.92,fh*.79,.21,0x383f40);put(glazing,u,.46,y+fh*.36,cw*.83,fh*.60,.07,0x6f8e90);put(solids,u,.50,y+fh*.82,cw*.92,.42,.15,spec.accent);for(const v of [-.26,0,.26])put(steel,u+cw*v,.52,y+fh*.36,.065,fh*.61,.08,0xc6c2b8)}
     else if(!glassfront){
      const ww=cw*(style==='palace'?.57:.72),hh=fh*.61;
      put(solids,u,.14,y+fh*.53,ww+.18,hh+.18,.24,spec.trim);put(glazing,u,.30,y+fh*.53,ww,hh,.07,spec.glass);put(steel,u,.36,y+fh*.53,.055,hh,.06,0xa7b2b0);
      if(style==='palace'&&j>0){put(solids,u,.46,y+fh*.70,ww+.34,.25,.64,spec.trim);put(solids,u-.48*ww,.43,y+fh*.52,.19,hh+.20,.57,spec.trim);put(solids,u+.48*ww,.43,y+fh*.52,.19,hh+.20,.57,spec.trim);put(solids,u,.49,y+fh*.24,ww+.35,.40,.65,spec.trim)}
      else if((style==='rotana'||style==='hotel'||style==='ramada'||style==='mixed'&&k%3===0)&&j>0&&front){put(solids,u,.52,y+fh*.20,cw*.94,.19,1.03,spec.trim);put(steel,u,1.03,y+fh*.40,cw*.89,.55,.055,0x9bacae)}
     }else if((style==='zarya'&&k>=bays/2||style==='curved'||style==='london')&&j>0&&front){put(solids,u,.56,y+fh*.18,cw*.95,.18,.99,spec.trim);put(steel,u,1.04,y+fh*.37,cw*.92,.50,.07,spec.glass)}
    }
   }
   if(style==='palace'||style==='ramada'||style==='rotana')for(let k=0;k<=bays;k++)put(solids,clamp(k*cw,.12,len-.12),.25,height/2,.23,height,.32,spec.trim);
   put(solids,len/2,.18,height+.17,len,.34,.35,spec.trim);
   const near=front?db.filter(p=>p.x>=minX-6&&p.x<=maxX+6&&p.z>=minZ-6&&p.z<=maxZ+6&&['shop','amenity','tourism','office'].includes(p.group)).sort((p,q)=>Math.hypot(p.x-x,p.z-z)-Math.hypot(q.x-x,q.z-z)):[];
   if(front&&(spec.sign||near.length))sign(city,spec.sign||near[0].ckb||near[0].name,point(len/2,.59,fh*.82),Math.min(len*.88,15),.70,Math.atan2(nx,nz));
  }
  if(style==='qaiwan'){
   // The podium occupies the mapped footprint. The taller blue-glass tower
   // above it is an original approximation of the recognizable photographic form.
   const long=pts.reduce((r,a,i)=>{const b=pts[(i+1)%pts.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);return !r||len>r.len?{a,b,len}:r},null),rot=Math.atan2(-(long.b[1]-long.a[1]),long.b[0]-long.a[0]),towerH=59.6,w=31,d=29;
   const tower=new T.Mesh(new T.BoxGeometry(w,towerH,d),makeGlass(style,14,32));tower.position.set(x,base+height+towerH/2,z);tower.rotation.y=rot;tower.castShadow=true;tower.receiveShadow=true;city.scene.add(tower);
   const dx=Math.cos(rot),dz=-Math.sin(rot),nx=Math.sin(rot),nz=Math.cos(rot);
   for(const side of [-1,1])for(const shift of [-.31,.28]){const X=x+dx*w*shift+nx*(d/2+.17)*side,Z=z+dz*w*shift+nz*(d/2+.17)*side;solids.push({x:X,z:Z,y:base+height+towerH/2-city.heightAt(X,Z),w:.62,h:towerH+.7,d:.65,rot,c:0xe1dbcf})}
   for(const side of [-1,1]){const X=x+dx*(w/2+.16)*side,Z=z+dz*(w/2+.16)*side;solids.push({x:X,z:Z,y:base+height+towerH/2-city.heightAt(X,Z),w:.60,h:towerH+.4,d:.48,rot,c:0xb4b9b8})}
   solids.push({x,z,y:height+towerH+.45,w:w+.25,h:.9,d:d+.25,c:0x516b78,rot});
  }
 }
 const g=new T.BoxGeometry(1,1,1),wall=new T.MeshStandardMaterial({map:city.assets.buildingPlaster||city.assets.concrete||null,color:0xffffff,roughness:.86});instance(city.scene,g,wall,solids);instance(city.scene,g,new T.MeshStandardMaterial({color:0xffffff,roughness:.33,metalness:.35,envMapIntensity:.8}),glazing);instance(city.scene,g,new T.MeshStandardMaterial({color:0xffffff,roughness:.55,metalness:.45}),steel);
}
