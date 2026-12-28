import * as T from 'three';

// Kanari Road, Zargata junction to the Haji Osman Allaf mosque.
// Map geometry from OSM / Overture; appearance interpreted from user-supplied
// May 2023 street references. Heights and facade features are estimates.
export const KANARI_IDS=new Set(['455734569','913207917']);
export const isKanari=(id)=>KANARI_IDS.has(id);
const styles={
 market:{height:13.4,floors:4,wall:0xb55b48,trim:0xe0c4a1,glass:0x45606c,accent:0x992d2f,sign:'TODAY MARKET  •  تۆدەی مارکێت'},
 turquoise:{height:10.8,floors:3,wall:0xdbd9cb,trim:0xe7e8e0,glass:0x285a65,accent:0x268b8c},
 yellow:{height:13.5,floors:4,wall:0xb9b5a5,trim:0xd29b35,glass:0x354e5b,accent:0x524e49},
 balcony:{height:13.1,floors:4,wall:0xb68b68,trim:0xe7cbb1,glass:0x52666b,accent:0x985e44},
 charcoal:{height:10.1,floors:3,wall:0x454545,trim:0xe8d3ae,glass:0x465c60,accent:0x323839},
 construction:{height:13.6,floors:4,wall:0xc5b8a4,trim:0xd9cbb8},
 mosque:{height:6.7,floors:1,wall:0xd1c7aa,trim:0xdcd1b3,glass:0x49766d,accent:0x277d65},
 mixed:{wall:0xc3b9a6,trim:0xd9d0bf,glass:0x4c6065,accent:0x796b58}
};
const landmarks=new Map([
 ['01f31609-ab9b-4665-a2dc-3523a4f0d93d','turquoise'],
 ['7eb2d1b3-aca2-4e90-be12-1557393e170f','market'],
 ['cc75ff71-280b-4fac-b631-c8e331b5c527','yellow'],
 ['8482e3a9-b563-4454-ac10-46f05d6551ad','balcony'],
 ['92985ede-8126-4559-a4d3-15efb499e6bc','charcoal'],
 ['4181a8d8-2c6a-4470-a24b-af519abdc0ff','construction'],
 ['1165395133','mosque'],
 ['1c34cd74-7424-4fd6-a4a3-14be40909f1b','construction']
]);
const zmin=-525,zmax=23;
function xAt(pts,z){for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];if(z>=Math.min(a[1],b[1])&&z<=Math.max(a[1],b[1])&&Math.abs(b[1]-a[1])>.001)return a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1])}return null}
function lines(data){const east=data.roads.find(r=>r[5]==='455734569')?.[4],west=data.roads.find(r=>r[5]==='913207917')?.[4];return east&&west?{east,west}:null}
function pair(l,z){const e=xAt(l.east,z),w=xAt(l.west,z);return e==null||w==null?null:{e,w,mid:(e+w)/2,gap:e-w}}
export function kanariWidth(data,id,a,b){const l=lines(data);if(!l)return 10;const p=pair(l,(a[1]+b[1])/2);return p?Math.max(5.6,Math.min(7.2,p.gap-.55)):6.0}
export function configureKanari(data){
 const l=lines(data);if(!l)return data;
 const buildings=data.buildings.map(([original,pts,id,kind,meta={}])=>{
  const x=pts.reduce((s,p)=>s+p[0],0)/pts.length,z=pts.reduce((s,p)=>s+p[1],0)/pts.length,p=pair(l,z);
  if(!p||z<zmin-10||z>zmax+12||Math.abs(x-p.mid)>48)return [original,pts,id,kind,meta];
  let style=landmarks.get(id);let face=-1,best=-Infinity;const area=pts.reduce((s,a,i)=>{const b=pts[(i+1)%pts.length];return s+a[0]*b[1]-b[0]*a[1]},0),sign=area>=0?1:-1;
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<3.4)continue;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,q=pair(l,mz);if(!q)continue;const nx=sign*dz/len,nz=-sign*dx/len,d=Math.min(Math.abs(mx-q.e),Math.abs(mx-q.w));if((q.mid-mx)*nx<2||d>25)continue;const score=len*(Math.abs(nx)*.7+.3)-d*.55;if(score>best){best=score;face=i}}
  if(!style&&face>=0&&Math.abs(x-p.mid)<28&&Math.max(...pts.map(q=>q[1]))-Math.min(...pts.map(q=>q[1]))>6)style='mixed';
  if(!style)return [original,pts,id,kind,meta];
  const s=styles[style],floors=s.floors||Math.max(2,Math.min(4,Math.round(original/3.1))),height=s.height||Math.max(original,floors*3.15);
  return [height,pts,id,style==='mosque'?kind:'commercial',{...meta,kanariStyle:style,kanariFront:face,kanariOriginalHeight:original,heightSource:'photo-estimate',floors}];
 });
 return {...data,buildings};
}
export const kanariWall=(meta)=>styles[meta?.kanariStyle]?.wall;
export function createKanariStreet(city,{instance,meshFrom}){
 const l=lines(city.data);if(!l)return;
 const top=[],sides=[],base=[],lamps=[],metal=[];
 const stats={medianBlocks:0,medianMetres:0,frontages:0,landmarks:0,lamps:0,trees:0,parking:0};
 city.kanariStats=stats;
 const q=(out,a,b,c,d)=>out.push(...a,...b,...c,...a,...c,...d);
 const dist=(s,x,z)=>{const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],t=Math.max(0,Math.min(1,((x-s.a[0])*dx+(z-s.a[1])*dz)/(s.length*s.length)));return Math.hypot(x-s.a[0]-dx*t,z-s.a[1]-dz*t)};
 const intersection=(x,z,pad=1)=>[...city.roadGrid.near(x,z,20)].some(s=>!isKanari(s.id)&&dist(s,x,z)<s.w*.5+pad);
 const box=(arr,x,z,y,w,h,d,c,rot=0,rz=0)=>arr.push({x,z,y,w,h,d,c,rot,rz});
 const parking=[];
 for(let z=zmax-8;z>zmin;z-=3.0){
  const p=pair(l,z),n=pair(l,z-2.94);if(!p||!n||p.gap<4.5||n.gap<4.5||intersection(p.mid,z,2.6)||intersection(n.mid,z-2.94,2.6))continue;
  // Continuous narrow raised concrete divider, separated into curb-sized slabs.
  const w=.39,lo=.227,hi=.415;
  const a=[p.mid-w,hi,z],b=[p.mid+w,hi,z],c=[n.mid+w,hi,z-2.94],d=[n.mid-w,hi,z-2.94];q(top,a,b,c,d);
  for(const [v,u] of [[a,b],[b,c],[c,d],[d,a]])q(sides,v,u,[u[0],lo,u[2]],[v[0],lo,v[2]]);
  // Asphalt under the divider so the mapped carriageways do not expose ground.
  q(base,[p.mid-1,.221,z+.04],[p.mid+1,.221,z+.04],[n.mid+1,.221,z-3],[n.mid-1,.221,z-3]);
  stats.medianBlocks++;stats.medianMetres+=2.94;
 }
 // Curved double-headed median lighting and overhead power cables, independent
 // of the original map-derived street furniture.
 for(let z=-30;z>zmin;z-=46){
  const p=pair(l,z);if(!p||p.gap<5||intersection(p.mid,z,4))continue;
  const x=p.mid;box(metal,x,z,3.7,.15,7,.15,0x929799);box(metal,x,z,.38,.44,.3,.44,0x999993);
  // segmented arms approximate the curved galvanized street-light profiles
  for(const s of [-1,1]){box(metal,x+s*.71,z,6.96,1.55,.09,.09,0x939a9b,0,s*.28);box(metal,x+s*1.61,z,7.14,1.0,.075,.08,0x8e9394);box(lamps,x+s*2.11,z,7.05,.65,.15,.26,0x777d7e)}
  stats.lamps++;
 }
 for(let z=-77;z>zmin;z-=45){
  const p=pair(l,z);if(!p||intersection(p.mid,z,4))continue;
  const a=p.w-7,b=p.e+7;
  for(const x of [a,b])if(!city.collides(x,z,.35)&&!intersection(x,z,1.5)){box(metal,x,z,3.5,.15,7,.15,0x776f62);box(metal,x,z,6.7,.9,.1,.12,0x625c51)}
  for(let j=0;j<3;j++)for(let k=0;k<12;k++){
   const t=k/12,u=(k+1)/12,x=a+(b-a)*t,xx=a+(b-a)*u;
   const y=6.7+j*.21-1.05*Math.sin(Math.PI*t),yy=6.7+j*.21-1.05*Math.sin(Math.PI*u);
   const slope=Math.atan2(yy-y,xx-x);box(metal,(x+xx)/2,z+j*.19,(y+yy)/2,Math.hypot(xx-x,yy-y),.024,.024,0x463f38,0,slope);
  }
 }
 // Trees and curbside slots stay outside moving lanes and mapped footprints.
 for(let z=-24;z>zmin;z-=10.5){
  const p=pair(l,z);if(!p)continue;
  for(const side of [-1,1]){
   const x=(side<0?p.w:p.e)+side*6.1;
   if(intersection(x,z,3)||city.collides(x,z,1.25))continue;
   if(Math.round(-z/10.5)%4===0){if(city.addTree(x,z,4.7+(Math.abs(Math.round(z))%4), 'broadleaf'))stats.trees++}
   else if(!city.collides(x,z-2.6,1.25)&&!city.collides(x,z+2.6,1.25)&&!city.vegetation.some(t=>Math.hypot(t.x-x,t.z-z)<3.5))parking.push({x,z,h:side<0?Math.PI:0});
  }
 }
 city.kanariParking=parking.slice(0,24);
 const curb=new T.MeshStandardMaterial({map:city.assets.concrete||null,color:0xb2aa9d,roughness:.97,side:T.DoubleSide});curb.userData.uvMetres=2.2;
 meshFrom(city.scene,base,city.roadMaterial);meshFrom(city.scene,top,curb);meshFrom(city.scene,sides,curb);
 instance(city.scene,new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xffffff,roughness:.76,metalness:.18}),metal);
 instance(city.scene,new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xffffff,roughness:.45}),lamps);
 // Start on the real northbound one-way carriageway, looking up Kanari Road.
 const spawn=pair(l,9);if(spawn){const s=city.segments.find(s=>s.id==='455734569'&&Math.min(s.a[1],s.b[1])<=9&&Math.max(s.a[1],s.b[1])>=9);if(s)city.kanariSpawn={x:spawn.e,z:9,h:Math.atan2(s.b[0]-s.a[0],s.a[1]-s.b[1])}}
}
function shopSign(city,text,color,point,w,height,heading){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;const c=canvas.getContext('2d');c.fillStyle='#292627';c.fillRect(0,0,1024,128);c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='bold 68px sans-serif';c.fillText(text,512,64,980);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.PlaneGeometry(w,height),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));m.position.set(point.x,city.heightAt(point.x,point.z)+point.y,point.z);m.rotation.y=heading;city.scene.add(m);
}
export function buildKanariBuildings(city,{instance}){
 const stats=city.kanariStats;if(!stats)return;
 const solid=[],glass=[];
 const db=city.data.places?.places||[];
 for(const [height,pts,id,kind,meta={}] of city.data.buildings){
  const style=meta.kanariStyle;if(!style)continue;
  const S=styles[style],floor=meta.floors,fh=height/floor;
  const minX=Math.min(...pts.map(p=>p[0])),maxX=Math.max(...pts.map(p=>p[0])),minZ=Math.min(...pts.map(p=>p[1])),maxZ=Math.max(...pts.map(p=>p[1])),x=(minX+maxX)/2,z=(minZ+maxZ)/2,ground=city.heightAt(x,z);
  if(style!=='mixed')stats.landmarks++;
  if(style==='construction'){
   // Open slabs and columns on the mapped footprint, rather than a closed box.
   
   const ori=pts.reduce((r,a,i)=>{const b=pts[(i+1)%pts.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);return !r||len>r.len?{dx:(b[0]-a[0])/len,dz:(b[1]-a[1])/len,len}:r},null);
   const dx=ori.dx,dz=ori.dz,nx=-dz,nz=dx,projs=pts.map(p=>[(p[0]-x)*dx+(p[1]-z)*dz,(p[0]-x)*nx+(p[1]-z)*nz]),u0=Math.min(...projs.map(p=>p[0])),u1=Math.max(...projs.map(p=>p[0])),v0=Math.min(...projs.map(p=>p[1])),v1=Math.max(...projs.map(p=>p[1])),W=u1-u0,D=v1-v0,rot=Math.atan2(-dz,dx);
   const put=(u,v,y,w,h,d,col)=>{const X=x+u*dx+v*nx,Z=z+u*dz+v*nz;solid.push({x:X,z:Z,y:ground+y-city.heightAt(X,Z),w,h,d,c:col,rot})};
   for(let f=0;f<=floor;f++){put((u0+u1)/2,(v0+v1)/2,f*fh+.16,W*.97,.32,D*.97,S.wall);if(f===floor)continue;for(let u=u0+.65;u<u1-.25;u+=(W-1.3)/Math.max(1,Math.ceil(W/4.5)))for(let v=v0+.65;v<v1-.25;v+=(D-1.3)/Math.max(1,Math.ceil(D/4.5)))put(u,v,f*fh+fh*.5,.47,fh,.48,S.trim)}
   continue;
  }
  if(style==='mosque'){
   // A slender green minaret, placed within the mapped mosque footprint.
   const mx=minX+(maxX-minX)*.23,mz=minZ+(maxZ-minZ)*.30;
   const g=city.heightAt(mx,mz);
   function cylinder(r1,r2,h,y,col){const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,12),new T.MeshStandardMaterial({color:col,roughness:.73}));m.position.set(mx,g+y,mz);m.castShadow=true;city.scene.add(m)}
   cylinder(1.18,1.22,19.8,9.9,0x388470);for(let y=3;y<19;y+=3.2)cylinder(1.23,1.23,.18,y,0xe1cfaa);
   cylinder(1.85,1.22,.6,19.7,0xc5b18d);cylinder(1.85,1.85,.85,20.35,0xe8d5aa);cylinder(.92,.99,5.2,23.2,0x388470);cylinder(.12,1.05,2.3,26.95,0x355d54);cylinder(.035,.035,1.1,28.5,0xc0a85c);
   for(let j=0;j<12;j++){const a=j*Math.PI/6;solid.push({x:mx+Math.cos(a)*1.19,z:mz+Math.sin(a)*1.19,y:g+10-city.heightAt(mx+Math.cos(a)*1.19,mz+Math.sin(a)*1.19),w:.085,h:18,d:.085,c:0xe4d9b6,rot:0})}
   continue;
  }
  const j=meta.kanariFront;if(j<0)continue;stats.frontages++;
  const a=pts[j],b=pts[(j+1)%pts.length],dx0=b[0]-a[0],dz0=b[1]-a[1],len=Math.hypot(dx0,dz0),dx=dx0/len,dz=dz0/len;
  const area=pts.reduce((s,p,i)=>{const q=pts[(i+1)%pts.length];return s+p[0]*q[1]-q[0]*p[1]},0),sign=area>=0?1:-1,nx=sign*dz,nz=-sign*dx,rot=Math.atan2(-dz,dx);
  const point=(u,v,y)=>{const X=a[0]+dx*u+nx*v,Z=a[1]+dz*u+nz*v;return{x:X,z:Z,y:ground+y-city.heightAt(X,Z)}};
  const put=(arr,u,v,y,w,h,d,col)=>arr.push({...point(u,v,y),w,h,d,c:col,rot});
  const mixed=style==='mixed',wall=mixed?[0xd3c4b1,0xb68d76,0xbeb9af,0xc7af91,0xb6b8ae][Math.abs(Math.round(x*z))%5]:S.wall;
  put(solid,len/2,.045,height/2,len,height,.12,wall);
  const n=Math.max(1,Math.round(len/(style==='charcoal'?6.3:style==='market'?4:3.1))),bay=len/n;
  // Horizontal relief, deeply inset-looking glass, cream pilasters and varied ground shops.
  for(let f=0;f<floor;f++){
   const y=f*fh;
   put(solid,len/2,.16,y+fh-.10,len,.22,.30,S.trim);
   for(let k=0;k<n;k++){
    const u=(k+.5)*bay;
    if(f===0){
     put(solid,u,.14,y+fh*.43,bay*.92,fh*.82,.18,0x424548);
     put(glass,u,.26,y+fh*.38,bay*.85,fh*.66,.055,style==='market'?0x415456:0x314b4d);
     for(const v of [-.27,0,.27])put(solid,u+bay*v,.32,y+fh*.38,.065,fh*.67,.08,0xbcbcb3);
     put(solid,u,.34,y+fh*.10,bay*.88,.16,.18,S.trim);
     put(solid,u,.28,y+fh*.85,bay*.96,.66,.25,style==='market'?0x34302e:S.accent);
     if(style==='market')put(solid,u,.70,y+fh*.69,bay*.98,.18,1.22,0xc23d39);
     else if((k+Math.round(x))%3===0)put(solid,u,.48,y+fh*.69,bay*.91,.14,.87,S.accent);
    }else{
     const modern=style==='turquoise'||style==='yellow',bal=style==='charcoal'||style==='balcony';
     const ww=bay*(modern?.86:bal?.82:style==='market'?.76:.66),hh=fh*(modern?.73:.55);
     put(solid,u,.15,y+fh*.54,ww+.20,hh+.22,.17,S.trim);
     put(glass,u,.25,y+fh*.54,ww,hh,.09,S.glass);
     for(const v of [-.28,0,.28])put(solid,u+ww*v,.32,y+fh*.54,.063,hh,.09,0xb1b6b6);
     put(solid,u,.34,y+fh*.54,ww,.055,.08,0xb1b6b6);
     if(bal){put(solid,u,.60,y+fh*.20,bay*.94,.18,1.12,S.trim);put(solid,u,1.12,y+fh*.43,bay*.92,.65,.06,style==='charcoal'?0x9f9381:0xd3bc9f);if(style==='charcoal'){put(solid,u,.9,y+fh*.88,bay*.94,.19,.9,S.trim);for(const k of [-.44,.44])put(solid,u+bay*k,.75,y+fh*.55,.18,fh*.70,.74,S.trim)}}
     else put(solid,u,.27,y+fh*.24,ww+.13,.11,.35,S.trim);
     if(mixed&&k%2===0)put(solid,u+bay*.35,.33,y+fh*.32,.48,.4,.35,0xd6d3c7);
    }
    if(style==='market'||style==='turquoise'||style==='yellow')put(solid,k*bay+.09,.18,height/2,.21,height,.32,S.trim);
   }
  }
  put(solid,len/2,.18,height+.16,len,.33,.35,style==='turquoise'?0x2d9a9c:S.trim);
  // Only mapped place names are printed on physical signs; no invented businesses.
  const near=db.filter(p=>p.x>=minX-4&&p.x<=maxX+4&&p.z>=minZ-4&&p.z<=maxZ+4&&['shop','amenity','office'].includes(p.group)).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));
  if(S.sign||near.length){const label=S.sign||near[0].ckb||near[0].name;shopSign(city,label,style==='market'?'#e95b54':'#f3e0ae',point(len/2,.48,fh*.85),Math.min(len*.9,12),.59,Math.atan2(nx,nz))}
 }
 instance(city.scene,new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({map:city.assets.concrete||null,color:0xffffff,roughness:.86}),solid);
 instance(city.scene,new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xffffff,roughness:.29,metalness:.35,envMapIntensity:.9}),glass);
}
