import * as T from 'three';
import {Terrain} from './terrain.js';
import {configureSalim,buildSalimStreet,buildSalimBuildings,salimWall,salimDepthAt,salimWallCollision} from './salim.js';
import {isKanari,kanariWidth,configureKanari,kanariWall,createKanariStreet,buildKanariBuildings} from './kanari.js';
import {buildPlaces} from './places.js';
import {buildHotel} from './landmark.js';
import {buildRoadSurfaces,buildStreetDetails} from './streets.js';
import {createVegetation} from './vegetation.js';
import {detailMappedBuildings,isDetailedFootprint,facadeTheme} from './facades.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const angle=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1]);
export const rand=(a,b)=>a+Math.random()*(b-a);
function seeded(n=733){return ()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296}}
const rng=seeded();
const cell=45;
export class Grid{
 constructor(){this.grid=new Map()}
 add(o,minX,minZ,maxX,maxZ){for(let x=Math.floor(minX/cell);x<=Math.floor(maxX/cell);x++)for(let z=Math.floor(minZ/cell);z<=Math.floor(maxZ/cell);z++){const k=x+','+z;if(!this.grid.has(k))this.grid.set(k,[]);this.grid.get(k).push(o)}}
 near(x,z,r=30){const out=new Set();for(let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++)for(let j=Math.floor((z-r)/cell);j<=Math.floor((z+r)/cell);j++)for(const obj of this.grid.get(i+','+j)||[])out.add(obj);return out}
}
function closest(x,z,s){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],t=clamp(((x-s.a[0])*dx+(z-s.a[1])*dz)/(s.length*s.length),0,1),px=s.a[0]+dx*t,pz=s.a[1]+dz*t;return {d:Math.hypot(x-px,z-pz),x:px,z:pz,t,s}}
function texture(draw,w=128,h=128){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t}
const material=(color,roughness=.82)=>new T.MeshStandardMaterial({color,roughness});
function quad(p,x1,z1,x2,z2,width,y){const len=Math.hypot(x2-x1,z2-z1);if(len<.01)return;const nx=-(z2-z1)/len,nz=(x2-x1)/len,n=Math.max(1,Math.ceil(len/4)),m=Math.max(1,Math.ceil(width/3.5));for(let i=0;i<n;i++)for(let j=0;j<m;j++){const t=i/n,u=(i+1)/n,r=width*(j/m-.5),q=width*((j+1)/m-.5),a=[x1+(x2-x1)*t+nx*r,y,z1+(z2-z1)*t+nz*r],b=[x1+(x2-x1)*u+nx*r,y,z1+(z2-z1)*u+nz*r],c=[x1+(x2-x1)*u+nx*q,y,z1+(z2-z1)*u+nz*q],d=[x1+(x2-x1)*t+nx*q,y,z1+(z2-z1)*t+nz*q];p.push(...a,...b,...c,...a,...c,...d)}}
function disk(p,x,z,r,y){const rings=Math.max(1,Math.ceil(r/4)),n=r>6?14:10;for(let k=0;k<rings;k++)for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2,lo=r*k/rings,hi=r*(k+1)/rings;const A=[x+Math.cos(a)*lo,y,z+Math.sin(a)*lo],B=[x+Math.cos(b)*lo,y,z+Math.sin(b)*lo],C=[x+Math.cos(b)*hi,y,z+Math.sin(b)*hi],D=[x+Math.cos(a)*hi,y,z+Math.sin(a)*hi];if(k===0)p.push(...A,...C,...D);else p.push(...A,...B,...C,...A,...C,...D)}}
function meshFrom(scene,positions,mat){if(!positions.length)return;const g=new T.BufferGeometry();const heights=scene.userData.groundHeight;if(heights)for(let i=0;i<positions.length;i+=3)positions[i+1]+=heights(positions[i],positions[i+2]);g.setAttribute('position',new T.Float32BufferAttribute(positions,3));if(mat.map){const uv=[];for(let i=0;i<positions.length;i+=3)uv.push(positions[i]/(mat.userData.uvMetres||8),positions[i+2]/(mat.userData.uvMetres||8));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))}g.computeVertexNormals();const m=new T.Mesh(g,mat);mat.side=T.DoubleSide;m.receiveShadow=true;scene.add(m);return m}
function instance(scene,geom,mat,objects){if(!objects.length)return null;const mesh=new T.InstancedMesh(geom,mat,objects.length),dummy=new T.Object3D();objects.forEach((o,i)=>{dummy.position.set(o.x,o.y+(scene.userData.groundHeight?.(o.x,o.z)||0),o.z);dummy.rotation.set(o.rx||0,o.rot||0,o.rz||0);dummy.scale.set(o.w||1,o.h||1,o.d||1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(o.c)mesh.setColorAt(i,new T.Color(o.c))});mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh}
export class City {
 constructor(data,scene,assets={}){const originalCount=data.buildings.length;if(data.overtureBuildings?.buildings?.length){data={...data,buildings:[...data.buildings,...data.overtureBuildings.buildings]}}data=configureSalim(configureKanari(data));this.assets=assets;this.data=data;this.buildingStats={original:originalCount,overture:data.overtureBuildings?.buildings?.length||0,total:data.buildings.length,estimatedOvertureHeights:data.overtureBuildings?.stats?.estimatedHeights||0};this.scene=scene;this.segments=[];this.roadGrid=new Grid();this.buildings=new Grid();this.graph=new Map();this.nodes=[];this.roads=data.roads;this.bounds=data.bounds;this.mapBuildings=[];this.vegetation=[];this.terrain=data.terrain?new Terrain(data.terrain,scene,assets):null;scene.userData.groundHeight=(x,z)=>this.heightAt(x,z);this.makeRoads();this.makeLandscape();this.makeBuildings();detailMappedBuildings(this,{instance});createKanariStreet(this,{instance,meshFrom});buildKanariBuildings(this,{instance});buildSalimStreet(this,{instance,meshFrom,disk});buildSalimBuildings(this,{instance});buildHotel(this);this.makeDetails();buildStreetDetails(this,{instance,meshFrom});this.makeGarden();createVegetation(this);this.makeBackdrop(data.backdrop);buildPlaces(this)}
 addTree(x,z,h,kind="broadleaf"){if(!this.assets.treeLeaves||!this.assets.treeBark)return false;if(this.vegetation.some(p=>Math.hypot(p.x-x,p.z-z)<Math.max(1.5,Math.min(p.h,h)*.52)))return true;this.vegetation.push({x,z,h,kind});return true}
 heightAt(x,z){return this.terrain?.height(x,z)||0}
 driveGround(x,z,h){return this.heightAt(x,z)-salimDepthAt(this,x,z,h)}
 roadY(x,z,h){return this.driveGround(x,z,h)+.22}
 wallCollision(x,z,nx,nz,h){return salimWallCollision(this,x,z,nx,nz,h)}
 nearest(x,z,limit=120){let result=null;for(const s of this.roadGrid.near(x,z,limit)){const q=closest(x,z,s);if(!result||q.d<result.d)result=q}return result}
 node(p){const k=p.join(',');if(!this.graph.has(k)){this.graph.set(k,{p,links:[],key:k});this.nodes.push(this.graph.get(k))}return this.graph.get(k)}
 makeRoads(){
 const profiles=this.data.streetDetails?.roadProfiles||{};
 for(const road of this.roads){
  const [osmName,osmKu,type,defaultW,pts,id]=road,profile=profiles[id]||{},kanari=isKanari(id),name=kanari?'Kanari Road':osmName,ku=kanari?'شەقامی کەناری':osmKu;
  const big=['primary','secondary','tertiary','trunk'].includes(type);
  const oneway=profile.oneway==='yes'?1:profile.oneway==='-1'?-1:0;
  const lanes=clamp(parseInt(profile.lanes)||((big||profile.lane_markings==='yes')?2:oneway?1:2),1,5);
  const explicitWidth=parseFloat(profile.width);const w=Number.isFinite(explicitWidth)&&explicitWidth>=3&&explicitWidth<=22?explicitWidth:profile.lanes?Math.max(defaultW,lanes*3.15):defaultW;
  const marked=!kanari&&profile.lane_markings!=='no'&&(big||profile.lane_markings==='yes'||parseInt(profile.lanes)>1);
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],length=dist(a,b);if(length<.2)continue;
    const s={a,b,length,w:kanari?kanariWidth(this.data,id,a,b):w,name,ku,type,big,id,profile,oneway,lanes,marked,kanari,osmName,salim:profile.salimClass||null};this.segments.push(s);
    this.roadGrid.add(s,Math.min(a[0],b[0])-s.w,Math.min(a[1],b[1])-s.w,Math.max(a[0],b[0])+s.w,Math.max(a[1],b[1])+s.w);
    const na=this.node(a),nb=this.node(b);if(oneway!==-1)na.links.push({to:nb,length});if(oneway!==1)nb.links.push({to:na,length});
  }
 }
 buildRoadSurfaces(this,{quad,disk,meshFrom});
 // Find a central stretch of Salim Street; spawn heading along its actual alignment.
 const candidates=this.segments.filter(s=>s.name==='Salim Street'&&s.length>18&&Math.abs((s.a[0]+s.b[0])/2)<620&&Math.abs((s.a[1]+s.b[1])/2)<560);
 const s=(candidates.length?candidates:this.segments.filter(s=>s.big)).sort((a,b)=>Math.hypot((a.a[0]+a.b[0])/2,(a.a[1]+a.b[1])/2)-Math.hypot((b.a[0]+b.b[0])/2,(b.a[1]+b.b[1])/2))[0];
 const approach=this.data.landmark&&this.segments.filter(q=>q.id==='734010292'&&q.length>18).sort((a,b)=>Math.abs(Math.hypot((a.a[0]+a.b[0])/2-this.data.landmark.x,(a.a[1]+a.b[1])/2-this.data.landmark.z)-270)-Math.abs(Math.hypot((b.a[0]+b.b[0])/2-this.data.landmark.x,(b.a[1]+b.b[1])/2-this.data.landmark.z)-270))[0];
 const start=approach||s;const h=angle(start.a,start.b)+(start.oneway===-1?Math.PI:0);this.spawn={x:(start.a[0]+start.b[0])/2+Math.cos(h)*start.w*.22,z:(start.a[1]+start.b[1])/2+Math.sin(h)*start.w*.22,h};
 this.bigSegments=this.segments.filter(s=>s.big&&s.length>14&&s.a[0]>this.bounds[0]+20&&s.a[0]<this.bounds[2]-20&&s.a[1]>this.bounds[1]+20&&s.a[1]<this.bounds[3]-20);
 }
 makeLandscape(){
 if(this.terrain)return;
 const t=texture((c,w,h)=>{c.fillStyle='#b2ab90';c.fillRect(0,0,w,h);for(let i=0;i<7000;i++){let v=145+Math.floor(rng()*50);c.fillStyle='rgba('+v+','+(v-8)+','+(v-20)+',.3)';c.fillRect(rng()*w,rng()*h,1+rng()*3,1+rng()*3)}},256,256);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(130,130);
 const groundTex=this.assets.concrete?.clone()||t;groundTex.wrapS=groundTex.wrapT=T.RepeatWrapping;groundTex.repeat.set(520,520);groundTex.needsUpdate=true;const ground=new T.Mesh(new T.PlaneGeometry(6500,6500),new T.MeshStandardMaterial({map:groundTex,color:0xebe4d9,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.03;this.scene.add(ground);
 const p=[],colors=[];const rings=180;
 for(let i=0;i<rings;i++){const a=i/rings*Math.PI*2,b=(i+1)/rings*Math.PI*2;function hill(t,r){return 115+170*Math.pow(.5+.5*Math.sin(t*5+.8),2)+80*Math.sin(t*11)**2+(r===1?30:0)}const ra=1900+200*Math.sin(a*7),rb=1900+200*Math.sin(b*7),oa=3100,ob=3100;const v1=[Math.sin(a)*ra,0,Math.cos(a)*ra],v2=[Math.sin(b)*rb,0,Math.cos(b)*rb],v3=[Math.sin(a)*(ra+640),hill(a,1),Math.cos(a)*(ra+640)],v4=[Math.sin(b)*(rb+640),hill(b,1),Math.cos(b)*(rb+640)],v5=[Math.sin(a)*oa,30,Math.cos(a)*oa],v6=[Math.sin(b)*ob,30,Math.cos(b)*ob];p.push(...v1,...v2,...v3,...v2,...v4,...v3,...v3,...v4,...v5,...v4,...v6,...v5);for(let j=0;j<4;j++){const col=new T.Color().setHSL(.095+rng()*.035,.30+rng()*.12,.36+rng()*.09);for(let k=0;k<3;k++)colors.push(col.r,col.g,col.b)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();this.scene.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,flatShading:false,side:T.DoubleSide,roughness:1})));
 }
 collides(x,z,r=1.1){for(const b of this.buildings.near(x,z,r+2)){if(!(x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ))continue;if(!b.pts)return true;let inside=false,edge=false;const rings=[b.pts,...(b.holes||[])];for(const pts of rings){let inRing=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],q=pts[j];if((a[1]>z)!==(q[1]>z)&&x<(q[0]-a[0])*(z-a[1])/(q[1]-a[1])+a[0])inRing=!inRing;const len=dist(a,q);if(len>.01&&closest(x,z,{a,b:q,length:len}).d<r)edge=true}if(inRing)inside=!inside}if(edge||inside)return true}return false}
 registerPolygon(pts,holes=[]){const b={minX:Math.min(...pts.map(p=>p[0])),maxX:Math.max(...pts.map(p=>p[0])),minZ:Math.min(...pts.map(p=>p[1])),maxZ:Math.max(...pts.map(p=>p[1])),pts,holes};this.buildings.add(b,b.minX,b.minZ,b.maxX,b.maxZ);this.mapBuildings.push(b)}
 registerBuilding(x,z,w,d){const b={minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2};this.buildings.add(b,b.minX,b.minZ,b.maxX,b.maxZ);this.mapBuildings.push(b)}
 makeBuildings(){
 // Original facade designs: weathered limestone/concrete, glazing with reflections,
 // recessed frames, curtains, shopfronts and roof details. Photo textures are CC0.
 const wallPhoto=this.assets.concrete?.image,styles=['stone','apartment','shops','glass'];
 const colors=[0xe4d5bb,0xf2eee4,0xc5b49b,0xdcc9ac,0xd6d4c9,0xe8dbcd,0xede6d7,0xdfd1bd,0xc6c8c2];
 const facadeCache=new Map();
 function facade(style,floors,noShop=false){
  const key=style+floors+noShop;if(facadeCache.has(key))return facadeCache.get(key);
  const tex=texture((c,W,H)=>{
   let base=style==='stone'?'#e7d6bd':style==='glass'?'#bcc1bf':style==='shops'?'#ddd5cb':'#e1d9ca';
   c.fillStyle=base;c.fillRect(0,0,W,H);if(wallPhoto){c.globalAlpha=.54;c.drawImage(wallPhoto,0,0,W,H);c.globalAlpha=1}
   const fh=H/floors,cols=style==='glass'?5:3,cw=W/cols;
   const rng2=seeded(style.charCodeAt(0)*917+floors*283);
   const drawWindow=(x,y,w,h,shop=false)=>{
    c.fillStyle='rgba(47,40,33,.22)';c.fillRect(x+4,y+6,w+5,h+6);
    c.fillStyle=style==='stone'?'#b1a38d':'#a7a5a0';c.fillRect(x-3,y-3,w+6,h+6);
    c.fillStyle='#333d41';c.fillRect(x,y,w,h);
    const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#9fb0b3');g.addColorStop(.28,'#697d84');g.addColorStop(.49,'#394f55');g.addColorStop(.70,'#253638');g.addColorStop(1,'#778487');c.fillStyle=g;c.fillRect(x+3,y+3,w-6,h-6);
    if(rng2()<.75&&!shop){c.fillStyle='rgba(218,209,184,.38)';const side=rng2()<.5?0:.7;c.fillRect(x+w*side+3,y+4,w*.29,h-8);c.fillStyle='rgba(76,73,64,.32)';for(let j=0;j<5;j++)c.fillRect(x+w*side+3+j*w*.055,y+5,1.2,h-10)}
    c.fillStyle='rgba(220,231,234,.22)';c.beginPath();c.moveTo(x+3,y+4);c.lineTo(x+w-4,y+4);c.lineTo(x+3,y+h*.68);c.closePath();c.fill();
    c.fillStyle='#aaa9a2';c.fillRect(x+w*.49,y,2.5,h);c.fillRect(x,y+h*.62,w,2);
    c.fillStyle='#d6c9ad';c.fillRect(x-5,y+h,w+10,4);
    c.fillStyle='rgba(25,24,20,.23)';c.fillRect(x-4,y+h+4,w+9,2);
   };
   for(let j=0;j<floors;j++){
    const y=j*fh;const shop=!noShop&&j===floors-1&&(style==='shops'||style==='glass');
    if(style==='stone'){c.strokeStyle='rgba(109,95,77,.22)';c.lineWidth=.8;for(let i=0;i<4;i++){c.beginPath();c.moveTo(0,y+i*fh/4);c.lineTo(W,y+i*fh/4);c.stroke();for(let x=(i%2?18:0);x<W;x+=56){c.beginPath();c.moveTo(x,y+i*fh/4);c.lineTo(x,y+(i+1)*fh/4);c.stroke()}}}
    c.fillStyle='rgba(238,231,215,.75)';c.fillRect(0,y+1,W,Math.max(2,fh*.035));c.fillStyle='rgba(63,56,48,.20)';c.fillRect(0,y+fh*.045,W,2);
    if(shop){
      c.fillStyle='#474d49';c.fillRect(0,y+fh*.09,W,fh*.17);
      c.textAlign='center';c.fillStyle='#f1ece0';c.font='bold '+Math.floor(fh*.14)+'px sans-serif';c.fillText(style==='shops'?'مارکێت   •   MARKET':'بازاڕ   •   BAZAAR',W/2,y+fh*.22);
      for(let i=0;i<3;i++)drawWindow(i*W/3+8,y+fh*.30,W/3-16,fh*.65,true);
    }else{
     const ww=cw*(style==='glass'?.82:style==='stone'?.58:.66),hh=fh*(style==='glass'?.80:.65);
     for(let i=0;i<cols;i++){const px=i*cw+(cw-ww)/2,py=y+fh*.14;drawWindow(px,py,ww,hh);
       if(style==='apartment'&&j<floors-1){c.fillStyle='#a49b86';c.fillRect(px-7,py+hh*.76,ww+14,fh*.11);c.fillStyle='#d7d0bc';c.fillRect(px-7,py+hh*.76,ww+14,2);c.strokeStyle='rgba(45,50,50,.65)';c.lineWidth=1.4;for(let k=0;k<8;k++){c.beginPath();c.moveTo(px-5+k*(ww+10)/7,py+hh*.54);c.lineTo(px-5+k*(ww+10)/7,py+hh*.76);c.stroke()}c.fillStyle='#444c4b';c.fillRect(px-6,py+hh*.53,ww+12,2)}
       if(style!=='glass'&&rng2()<.3){const ax=px+ww+2,ay=py+hh*.68;c.fillStyle='#d5d4cc';c.fillRect(ax,ay,cw*.17,fh*.16);c.fillStyle='#777d7b';c.fillRect(ax+2,ay+2,cw*.17-4,fh*.16-4);c.fillStyle='rgba(50,49,43,.35)';for(let t=0;t<4;t++)c.fillRect(ax+3,ay+3+t*2,cw*.17-6,1)}
     }
    }
    // Dust/rain streaks, vertical wall divisions and coping.
    for(let i=0;i<18;i++){c.fillStyle='rgba(75,65,53,'+(rng2()*.065)+')';c.fillRect(rng2()*W,y,1+rng2()*3,fh*rng2())}
    c.fillStyle='rgba(80,76,65,.13)';c.fillRect(0,y+fh-3,W,3);
   }
  },512,512);tex.anisotropy=4;facadeCache.set(key,tex);return tex;
 }
 const groups=new Map(),roofs=[],parapets=[],balconies=[],rails=[],tanks=[],plinth=[],canopies=[],shadowPositions=[],footGeos=[],wallGeos=[],detailWalls=[],hotelWalls=[],hotelRoofs=[];
 const trim=material(0xffffff,.84),roofMat=new T.MeshStandardMaterial({map:this.assets.concrete||null,color:0xbdb6a8,roughness:.96}),metal=material(0x777a74,.69);
 const shade=(points,height)=>{
  const dx=height*.55,dz=-height*.52;const p=points.concat(points.map(v=>[v[0]+dx,v[1]+dz])).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const lower=[],upper=[];for(const a of p){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),a)<=0)lower.pop();lower.push(a)}
  for(const a of [...p].reverse()){while(upper.length>1&&cross(upper.at(-2),upper.at(-1),a)<=0)upper.pop();upper.push(a)}
  const hull=lower.slice(0,-1).concat(upper.slice(0,-1));for(let i=1;i<hull.length-1;i++)for(const v of [hull[0],hull[i],hull[i+1]])shadowPositions.push(v[0],.249,v[1])
 };
 const rectangle=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
 for(const [height,pts,id,kind,meta={}] of this.data.buildings){
  const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs),w=maxX-minX,d=maxZ-minZ,x=(minX+maxX)/2,z=(minZ+maxZ)/2;
  if(w<2||d<2||w>170||d>170)continue;
  if(meta.kanariStyle==='construction'){this.registerPolygon(pts,meta.holes||[]);shade(pts,height);continue;}
  const hotelWing=this.data.landmark&&id?.startsWith('156013928')||this.data.landmark&&id?.startsWith('156013929');const base=Math.min(...pts.map(p=>this.heightAt(...p)),this.heightAt(x,z))-.25,roof=this.heightAt(x,z)+height;const shape=new T.Shape(pts.map(p=>new T.Vector2(p[0],-p[1])));for(const h of meta.holes||[])shape.holes.push(new T.Path(h.map(p=>new T.Vector2(p[0],-p[1]))));const geo=new T.ExtrudeGeometry(shape,{depth:roof-base,bevelEnabled:false});geo.rotateX(-Math.PI/2);geo.translate(0,base,0);
  const col=new T.Color(kanariWall(meta)??salimWall(meta)??facadeTheme(id).wall),v=new Float32Array(geo.attributes.position.count*3);for(let k=0;k<v.length;k+=3){v[k]=col.r;v[k+1]=col.g;v[k+2]=col.b}geo.setAttribute('color',new T.BufferAttribute(v,3));
  function split(group){const g=new T.BufferGeometry();for(const key of ['position','normal','uv','color']){const a=geo.attributes[key];g.setAttribute(key,new T.BufferAttribute(a.array.slice(group.start*a.itemSize,(group.start+group.count)*a.itemSize),a.itemSize))}if(group.materialIndex===0){const rgb=new T.Color(facadeTheme(id).roof),a=g.attributes.color.array;for(let k=0;k<a.length;k+=3){a[k]=rgb.r;a[k+1]=rgb.g;a[k+2]=rgb.b}}return g}
  for(const group of geo.groups)(hotelWing?(group.materialIndex===1?hotelWalls:hotelRoofs):(group.materialIndex===1?(isDetailedFootprint(this,pts,height,id)?detailWalls:wallGeos):footGeos)).push(split(group));geo.dispose();this.registerPolygon(pts,meta.holes||[]);shade(pts,height)
 }
 if(footGeos.length){const g=mergeGeometries(footGeos,false);if(g){const tex=this.assets.concrete?.clone();if(tex){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(.22,.22);tex.needsUpdate=true}const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,map:tex||null,roughness:.95}));m.castShadow=true;m.receiveShadow=true;this.scene.add(m)}footGeos.forEach(x=>x.dispose())}
 if(wallGeos.length){const g=mergeGeometries(wallGeos,false);const tex=facade('stone',3,true).clone();tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(.115,.105);tex.needsUpdate=true;if(g){const m=new T.Mesh(g,new T.MeshStandardMaterial({map:tex,vertexColors:true,roughness:.82}));m.castShadow=true;m.receiveShadow=true;this.scene.add(m)}wallGeos.forEach(x=>x.dispose())}
 if(detailWalls.length){const g=mergeGeometries(detailWalls,false),tex=this.assets.concrete?.clone();if(tex){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(.34,.34);tex.needsUpdate=true}if(g){const m=new T.Mesh(g,new T.MeshStandardMaterial({map:tex||null,vertexColors:true,roughness:.91}));m.castShadow=true;m.receiveShadow=true;this.scene.add(m)}detailWalls.forEach(g=>g.dispose())}
 if(hotelRoofs.length){const g=mergeGeometries(hotelRoofs,false);this.scene.add(new T.Mesh(g,material(0xdcd6c5,.58)));hotelRoofs.forEach(x=>x.dispose())}
 if(hotelWalls.length){const g=mergeGeometries(hotelWalls,false),tex=facade('glass',2,true).clone();tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(.19,.14);tex.needsUpdate=true;this.scene.add(new T.Mesh(g,new T.MeshStandardMaterial({map:tex,color:0xc0d1d5,metalness:.33,roughness:.32,envMapIntensity:1.1})));hotelWalls.forEach(x=>x.dispose())}
 let count=0;
 if(!this.data.overtureBuildings?.buildings?.length)for(let x=this.bounds[0]+15;x<this.bounds[2]-15;x+=19)for(let z=this.bounds[1]+15;z<this.bounds[3]-15;z+=19){
  if(rng()<.25)continue;const px=x+(rng()-.5)*10,pz=z+(rng()-.5)*10,near=this.nearest(px,pz,75);
  if(!near||near.d<near.s.w/2+7.9||near.d>46)continue;
  if(this.data.landmark&&Math.hypot(px-this.data.landmark.x,pz-this.data.landmark.z)<225)continue;const w=7+rng()*10,d=8+rng()*7;if(this.collides(px,pz,Math.max(w,d)*.72+1))continue;
  let safe=true;for(const s of this.roadGrid.near(px,pz,26)){if(closest(px,pz,s).d<s.w/2+Math.hypot(w,d)/2+1.5){safe=false;break}}if(!safe)continue;
  const tall=near.s.big&&rng()<.10,floors=tall?5+Math.floor(rng()*3):near.s.big?2+Math.floor(rng()*3):1+Math.floor(rng()*3),h=floors*3.15,c=colors[Math.floor(rng()*colors.length)],style=tall?(rng()<.4?'glass':'stone'):(near.s.big&&rng()<.65?'shops':styles[Math.floor(rng()*3)]),key=style+floors;
  if(!groups.has(key))groups.set(key,{style,floors,blocks:[]});groups.get(key).blocks.push({x:px,y:h/2+.08,z:pz,w,h,d,c});count++;
  roofs.push({x:px,y:h+.22,z:pz,w:w+.22,h:.3,d:d+.22,c:0xc8c0ae});
  for(const side of [-1,1]){
    parapets.push({x:px+side*(w/2-.1),y:h+.46,z:pz,w:.23,h:.55,d:d,c:0xcfc6b5});
    parapets.push({x:px,y:h+.46,z:pz+side*(d/2-.1),w:w,h:.55,d:.23,c:0xcfc6b5});
  }
  plinth.push({x:px,y:.18,z:pz,w:w+.65,h:.25,d:d+.65,c:0xafa798});
  if(rng()<.44)tanks.push({x:px+w*.22,y:h+1.08,z:pz-d*.24,w:1.5,h:1.4,d:1.5,c:rng()<.5?0xbfc2b6:0x565d57});
  if(style==='apartment'&&near.s.big){for(let i=1;i<floors;i++){const y=i*3.15+.45;balconies.push({x:px,y,z:pz+d/2+.5,w:w*.72,h:.17,d:1.15,c:0xc6bdae});rails.push({x:px,y:y+.47,z:pz+d/2+1,w:w*.72,h:.07,d:.065,c:0x454b49})}}
  if(style==='shops'){canopies.push({x:px,y:2.85,z:pz+d/2+.63,w:w*.94,h:.18,d:1.38,c:rng()<.5?0x91866b:0x4d6155})}
  this.registerBuilding(px,pz,w,d);shade(rectangle(px,pz,w,d),h)
 }
 for(const {style,floors,blocks} of groups.values()){const m=new T.MeshStandardMaterial({map:facade(style,floors),normalMap:this.assets.concreteNormal||null,normalScale:new T.Vector2(.09,.09),roughness:style==='glass'?.53:.78,metalness:style==='glass'?.12:0,color:0xffffff});instance(this.scene,new T.BoxGeometry(1,1,1),m,blocks)}
 instance(this.scene,new T.BoxGeometry(1,1,1),roofMat,roofs);instance(this.scene,new T.BoxGeometry(1,1,1),trim,parapets);
 instance(this.scene,new T.BoxGeometry(1,1,1),trim,plinth);instance(this.scene,new T.BoxGeometry(1,1,1),trim,balconies);instance(this.scene,new T.BoxGeometry(1,1,1),metal,rails);instance(this.scene,new T.BoxGeometry(1,1,1),trim,canopies);instance(this.scene,new T.CylinderGeometry(.5,.5,1,12),trim,tanks);
 this.shadowMaterial=new T.MeshBasicMaterial({color:0x1c2d39,transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide});meshFrom(this.scene,shadowPositions,this.shadowMaterial).renderOrder=1;
 this.syntheticCount=count;
 }
 makeDetails(){const trunks=[],crowns=[],poles=[],lights=[],bushes=[],planters=[],used=new Grid();for(const s of this.bigSegments){if(s.length<16||s.salim)continue;const dx=(s.b[0]-s.a[0])/s.length,dz=(s.b[1]-s.a[1])/s.length;for(let t=8;t<s.length-3;t+=22){const side=rng()<.5?1:-1,x=s.a[0]+dx*t-dz*(s.w/2+2.5)*side,z=s.a[1]+dz*t+dx*(s.w/2+2.5)*side;let near=this.nearest(x,z,20);if(this.data.landmark&&Math.hypot(x-this.data.landmark.x,z-this.data.landmark.z)<155||!near||near.d<near.s.w/2+.8||this.collides(x,z,1.5)||[...used.near(x,z,8)].some(o=>Math.hypot(o.x-x,o.z-z)<10))continue;used.add({x,z},x,z,x,z);if(rng()<.52){const h=4+rng()*2;if(this.addTree(x,z,h+1.3))continue;planters.push({x,y:.12,z,w:1.55,h:.24,d:1.55,c:0xb8b0a0});trunks.push({x,y:h/2,z,w:.22,h,d:.22,c:0x755b38});crowns.push({x,y:h,z,w:2.5,h:3.3,d:2.5,c:rng()<.5?0x647f4a:0x527643});for(let i=0;i<5;i++){const a=rng()*6.283,r=.45+rng()*1.2;crowns.push({x:x+Math.cos(a)*r,y:h+(rng()-.5)*1.7,z:z+Math.sin(a)*r,w:1.3+rng()*1.3,h:1.1+rng()*1.8,d:1.3+rng()*1.3,c:[0x506b35,0x637b42,0x80904a,0x50683b][i%4]});}}else if(!this.data.streetDetails){poles.push({x,y:3.8,z,w:.13,h:7.6,d:.13,c:0x5d615d});lights.push({x:x+dz*.7*side,y:7.55,z:z-dx*.7*side,w:1.2,h:.22,d:.38,rot:Math.atan2(dx,dz),c:0xd0c9aa})}}}
 instance(this.scene,new T.BoxGeometry(1,1,1),material(0xffffff),planters);instance(this.scene,new T.CylinderGeometry(.5,.7,1,9),material(0xffffff),trunks);const leafTex=texture((c,W,H)=>{
 const r=seeded(92381);c.clearRect(0,0,W,H);
 for(let k=0;k<1250;k++){const a=r()*Math.PI*2,rr=Math.sqrt(r())*(.78+.18*Math.sin(a*7)+.07*Math.sin(a*13)),x=W/2+Math.cos(a)*rr*W*.47,y=H/2+Math.sin(a)*rr*H*.47;const hue=91+Math.floor(r()*24),light=29+Math.floor(r()*29);c.fillStyle='hsl('+hue+' 32% '+light+'%)';c.beginPath();c.ellipse(x,y,1.5+r()*5,1.2+r()*3,a,0,Math.PI*2);c.fill()}
 },256,256);leafTex.anisotropy=2;const cards=[];for(const angle of [0,Math.PI/3,Math.PI*2/3]){const g=new T.PlaneGeometry(1,1);g.rotateY(angle);cards.push(g)}const top=new T.PlaneGeometry(1,1);top.rotateX(Math.PI/2);cards.push(top);instance(this.scene,mergeGeometries(cards),new T.MeshStandardMaterial({map:leafTex,side:T.DoubleSide,alphaTest:.53,roughness:1,color:0xf2f5dd}),crowns);cards.forEach(g=>g.dispose());instance(this.scene,new T.CylinderGeometry(.5,.6,1,6),material(0xffffff),poles);this.lights=instance(this.scene,new T.BoxGeometry(1,1,1),material(0xffffff),lights)
 }
 makeBackdrop(data){
  if(!data||!this.data.landmark)return;
  const dx=(data.origin[1]-this.data.origin[1])*111320*Math.cos(this.data.origin[0]*Math.PI/180),dz=(this.data.origin[0]-data.origin[0])*111320;
  const r=seeded(4612),objects=[],roofs=[],cells=new Grid();const c=[0xc1b8a6,0xd5c7af,0xb5b0a0,0xcfbea5,0xddccb1];
  for(const road of data.roads){const pts=road[4];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],len=dist(a,b);if(len<.2)continue;const nx=-(b[1]-a[1])/len,nz=(b[0]-a[0])/len;for(let j=4;j<len;j+=15){if(r()<.22)continue;for(const sign of [-1,1]){const x=dx+a[0]+(b[0]-a[0])*j/len+sign*nx*(road[3]/2+9+r()*4),z=dz+a[1]+(b[1]-a[1])*j/len+sign*nz*(road[3]/2+9+r()*4);if([...cells.near(x,z,10)].some(p=>Math.hypot(p.x-x,p.z-z)<10))continue;const w=8+r()*8,d=9+r()*7,h=5+r()*12;cells.add({x,z},x,z,x,z);objects.push({x,z,y:h/2,w,h,d,c:c[Math.floor(r()*c.length)]});roofs.push({x,z,y:h+.1,w:w+.24,h:.2,d:d+.24,c:0xb0a895});}}}}
  instance(this.scene,new T.BoxGeometry(1,1,1),material(0xffffff,.97),objects);instance(this.scene,new T.BoxGeometry(1,1,1),material(0xffffff,.97),roofs);
 }
 makeGarden(){
  if(!this.data.landmark)return;
  const bushes=[],trunks=[],crowns=[],rocks=[],rng3=seeded(2709),l=this.data.landmark;
  for(let i=0;i<620;i++){const x=l.x+(rng3()-.5)*420,z=l.z+(rng3()-.5)*450;const d=Math.hypot(x-l.x,z-l.z);if(d>225||d<35||this.collides(x,z,2.3))continue;const road=this.nearest(x,z,45);if(road&&road.d<road.s.w/2+3.2)continue;
    // Scattered ornamental shrubs and cypress-like evergreens.
    if(rng3()<.24){const h=3+rng3()*3;if(this.addTree(x,z,h+1.2,i%3===0?"cypress":"broadleaf"))continue;trunks.push({x,z,y:h*.21,w:.24,h:h*.42,d:.24,c:0x6d5d45});crowns.push({x,z,y:h*.62,w:1.6+rng3()*.65,h:h*.78,d:1.6+rng3()*.65,c:[0x536f48,0x657b48,0x3c6545][i%3]});}
    else if(rng3()<.78){const h=.42+rng3()*.7;if(this.addTree(x,z,h*1.7,'shrub'))continue;bushes.push({x,z,y:h*.44,w:1.25+rng3(),h,d:1.25+rng3(),c:[0x627a49,0x738647,0x91a05a,0x526e43][i%4]});}
    else rocks.push({x,z,y:.28,w:1.1+rng3(),h:.48,d:.95,c:0xb9ac91});
  }
  instance(this.scene,new T.CylinderGeometry(.5,.7,1,7),material(0xffffff),trunks);instance(this.scene,new T.SphereGeometry(.5,8,7),material(0xffffff,.96),bushes);instance(this.scene,new T.ConeGeometry(.5,1,8),material(0xffffff,.96),crowns);instance(this.scene,new T.DodecahedronGeometry(.5,0),material(0xffffff,.95),rocks);
 }
 nearestNode(x,z){let best=null,d=Infinity;for(const n of this.nodes){const q=Math.hypot(x-n.p[0],z-n.p[1]);if(q<d){d=q;best=n}}return best}
 route(start,end){if(!start||!end)return [];const score=new Map([[start.key,0]]),prev=new Map(),queue=[[0,start]],done=new Set();while(queue.length){queue.sort((a,b)=>b[0]-a[0]);const [cost,n]=queue.pop();if(done.has(n.key))continue;done.add(n.key);if(n===end){const route=[n.p];let cur=n;while(cur!==start){cur=prev.get(cur.key);if(!cur)return [];route.push(cur.p)}return route.reverse()}for(const {to,length} of n.links){const next=cost+length;if(next<(score.get(to.key)??Infinity)){score.set(to.key,next);prev.set(to.key,n);queue.push([next,to])}}}return []}
 makeJob(x,z){const start=this.nearestNode(x,z);for(let i=0;i<70;i++){const s=this.bigSegments[Math.floor(rng()*this.bigSegments.length)],end=this.node(s.b),direct=dist([x,z],end.p);if(direct<300||direct>900)continue;const route=this.route(start,end);if(route.length>3){const length=route.slice(1).reduce((n,p,j)=>n+dist(route[j],p),0);if(length<1700)return {end: end.p,route, name:s.name,ku:s.ku,reward:Math.round(length/50)*1000}}}return null}
}
