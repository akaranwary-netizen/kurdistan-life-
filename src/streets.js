import * as T from 'three';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function seeded(n){return ()=>((n=(n*1664525+1013904223)>>>0)/4294967296)}
const random=seeded(153728);
const mat=(color,roughness=.92,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const box=new T.BoxGeometry(1,1,1);
const cylinder=new T.CylinderGeometry(.5,.5,1,9);
function at(s,d,lateral=0){const dx=(s.b[0]-s.a[0])/s.length,dz=(s.b[1]-s.a[1])/s.length;return [s.a[0]+dx*d-dz*lateral,s.a[1]+dz*d+dx*lateral]}
function distance(s,x,z){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],t=clamp(((x-s.a[0])*dx+(z-s.a[1])*dz)/(s.length*s.length),0,1);return Math.hypot(x-s.a[0]-dx*t,z-s.a[1]-dz*t)}
function otherRoad(city,s,x,z,pad=.1){for(const k of city.roadGrid.near(x,z,10))if(k.id!==s.id&&distance(k,x,z)<k.w/2+pad)return true;return false}
function strip(out,s,a,b,l,r,y){const p=at(s,a,l),q=at(s,b,l),v=at(s,b,r),w=at(s,a,r);out.push(p[0],y,p[1],q[0],y,q[1],v[0],y,v[1],p[0],y,p[1],v[0],y,v[1],w[0],y,w[1])}
function sideFace(out,s,a,b,l,y1,y2){const p=at(s,a,l),q=at(s,b,l);out.push(p[0],y1,p[1],q[0],y1,q[1],q[0],y2,q[1],p[0],y1,p[1],q[0],y2,q[1],p[0],y2,p[1])}
function canvasTexture(draw,w=512,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
function pavers(){return canvasTexture((c,w,h)=>{const r=seeded(8271);c.fillStyle='#8f8579';c.fillRect(0,0,w,h);for(let j=0;j<16;j++)for(let i=-1;i<8;i++){const x=i*64+(j%2)*32,y=j*32;const v=Math.floor(r()*30);c.fillStyle=j%6===0?'rgb('+(155+v)+','+(139+v)+','+(119+v)+')':'rgb('+(146+v)+','+(91+v)+','+(75+v)+')';c.fillRect(x+1,y+1,62,30);c.fillStyle='#ffffff20';c.fillRect(x+1,y+1,62,1);c.fillStyle='#24181230';c.fillRect(x+1,y+30,62,1)}for(let i=0;i<24000;i++){c.fillStyle=r()<.5?'#e9d1b31c':'#332e2318';c.fillRect(r()*w,r()*h,1+r()*2,1+r()*2)}},512)}
export function buildRoadSurfaces(city,{quad,disk,meshFrom}){
 const kanariAsphalt=[],asphalt=[],paving=[],plain=[],curb=[],risers=[],gutter=[],white=[],yellow=[],patches=[],verges=[];
 const stats={oneway:0,marked:0,sidewalkMetres:0};let lastId=null,chain=0;const joins=new Set();
 const approach=new Set(['734010292','734011825','734011826','318952417']);
 for(const s of city.segments){
  if(lastId!==s.id){lastId=s.id;chain=0;if(s.oneway)stats.oneway++;if(s.marked)stats.marked++}
  if(s.salim==='tunnel')continue;
  quad(s.kanari?kanariAsphalt:asphalt,...s.a,...s.b,s.w,.22);for(const p of [s.a,s.b]){const key=p.join(',')+':'+s.w;if(!joins.has(key)){joins.add(key);disk(s.kanari?kanariAsphalt:asphalt,...p,s.w/2,.22)}}
  const sw=s.salim==='main'?3.25:s.salim==='surface'?2.1:s.kanari?2.1:s.big?1.65:approach.has(s.id)?1.35:1.02;
  // Three-metre intervals keep the curbs out of intersecting carriageways.
  const segments=Math.ceil(s.length/4.5);
  for(let i=0;i<segments;i++){
   const a=s.length*i/segments,b=s.length*(i+1)/segments,mid=(a+b)/2;
   for(const side of [-1,1]){
    if((s.kanari||s.salim==='main')&&side===-1)continue; // leave inner edge clear for the narrow concrete median
    const tag=s.profile[side===-1?'sidewalk:left':'sidewalk:right']||s.profile.sidewalk;if(['no','none','separate'].includes(tag)||tag==='left'&&side===1||tag==='right'&&side===-1)continue;
    const off=side*s.w/2,inner=off+side*.03,edge=off+side*.19,outer=off+side*sw;
    const [x,z]=at(s,mid,off+side*.72);
    if(otherRoad(city,s,x,z,.7)||otherRoad(city,s,...at(s,a,edge),.15)||otherRoad(city,s,...at(s,b,edge),.15))continue;
    strip(curb,s,a,b,inner,edge,.34);
    sideFace(risers,s,a,b,inner,.21,.34);
    strip(s.big||approach.has(s.id)?plain:paving,s,a,b,edge,outer,.335);
    sideFace(risers,s,a,b,outer,.04,.335);
    strip(gutter,s,a,b,off-side*.17,off-side*.02,.229);
    stats.sidewalkMetres+=b-a;
    if(approach.has(s.id)){
     const [vx,vz]=at(s,mid,outer+side*1.3);
     if(!otherRoad(city,s,vx,vz,1.2))strip(verges,s,a,b,outer,outer+side*2.4,.07);
    }
   }
  }
  if(s.marked&&s.lanes>=2){
   for(let lane=1;lane<s.lanes;lane++){
    const off=s.w*(lane/s.lanes-.5);
    const centre=!s.oneway&&s.lanes===2;
    for(let a=0;a<s.length;){const phase=(chain+a)%10,b=Math.min(s.length,a+(phase<3.4?3.4-phase:10-phase));if(b-a<.0001){a+=.001;continue}
      if(phase<3.4&&b-a>.08&&!otherRoad(city,s,...at(s,(a+b)/2,off),1.8))strip(centre?yellow:white,s,a,b,off-.055,off+.055,.244);a=b;
    }
   }
   if(s.big)for(const side of [-1,1])for(let a=0;a<s.length;a+=4){const b=Math.min(s.length,a+4),off=side*(s.w/2-.35);if(!otherRoad(city,s,...at(s,(a+b)/2,off),1.2))strip(white,s,a,b,off-.045,off+.045,.242)}
  }
  if(s.length>10)for(let t=5+random()*9;t<s.length-2;t+=15+random()*16){
   const off=(random()-.5)*s.w*.65,len=.6+random()*2.4,width=.35+random()*.8;
   if(!otherRoad(city,s,...at(s,t,off),.3))strip(patches,s,t,t+len,off-width/2,off+width/2,.233);
  }
  chain+=s.length;
 }
 const pavingMat=new T.MeshStandardMaterial({map:city.assets.brickPaving||pavers(),normalMap:city.assets.brickNormal||null,normalScale:new T.Vector2(.25,.25),color:0xf0e7dc,roughness:.96});pavingMat.userData.uvMetres=2.1;
 const concrete=new T.MeshStandardMaterial({map:city.assets.paving||city.assets.concrete,color:0xd0c6b7,roughness:.94});concrete.userData.uvMetres=3.3;
 const curbMat=new T.MeshStandardMaterial({map:city.assets.concrete,color:0xbdb8ac,roughness:.96});curbMat.userData.uvMetres=3.5;
 city.roadMaterial=new T.MeshStandardMaterial({map:city.assets.patchRoad||city.assets.asphalt,normalMap:city.assets.patchNormal||city.assets.asphaltNormal,roughnessMap:city.assets.patchRough||null,normalScale:new T.Vector2(.32,.32),roughness:.94,color:0xd0cdc6});city.roadMaterial.userData.uvMetres=3.4;
 const repair=new T.MeshStandardMaterial({map:city.assets.asphalt,color:0x90918f,roughness:.95});repair.userData.uvMetres=5;
 const kanariMat=city.roadMaterial.clone();kanariMat.color.set(0xbfb3a5);kanariMat.userData.uvMetres=3.4;meshFrom(city.scene,kanariAsphalt,kanariMat);meshFrom(city.scene,asphalt,city.roadMaterial);meshFrom(city.scene,paving,pavingMat);meshFrom(city.scene,plain,concrete);meshFrom(city.scene,curb,curbMat);meshFrom(city.scene,risers,curbMat);
 meshFrom(city.scene,gutter,mat(0x4b4a46));meshFrom(city.scene,patches,repair);meshFrom(city.scene,white,mat(0xd7d3bc));meshFrom(city.scene,yellow,mat(0xd1b05a));const grass=new T.MeshStandardMaterial({map:city.assets.grass||city.assets.ground||null,color:city.assets.grass?0xd5ddbe:0x899768,roughness:1});grass.userData.uvMetres=2.5;meshFrom(city.scene,verges,grass);
 city.roadStats=stats;
}
export function buildStreetDetails(city,{instance,meshFrom}){
 const sets={poles:[],crossbars:[],insulators:[],lamps:[],lampHeads:[],lampGlass:[],bins:[],lids:[],wheels:[],cabinets:[],signPosts:[],signalCases:[],red:[],amber:[],green:[],manhole:[],drain:[],walls:[],coping:[],pillars:[],gates:[],gateBars:[],trees:[],treeCrowns:[],shrubs:[]},signs=new Map(),placed=[],utilities=[],wires=[],paint=[],stops=[];
 const stats={};const bounds=city.bounds;const roadPlaced=[];
 const nearPoint=(x,z,r=2,kind=null)=>placed.some(p=>(!kind||p.kind===kind)&&Math.hypot(x-p.x,z-p.z)<r);
 const b=(set,x,z,y,w,h,d,c,rot=0,rx=0,rz=0)=>sets[set].push({x,z,y,w,h,d,c,rot,rx,rz});
 function roadside(s,t,side,extra=.65){
  const [x,z]=at(s,t,side*(s.w/2+extra));const n=city.nearest(x,z,15);
  if(!n||n.d<n.s.w/2+.25||otherRoad(city,s,x,z,.4)||city.collides(x,z,.38)||x<bounds[0]+2||x>bounds[2]-2||z<bounds[1]+2||z>bounds[3]-2)return null;
  return {x,z};
 }
 function lamp(p,s,side,mapped=true){const {x,z}=p,dx=(s.b[0]-s.a[0])/s.length,dz=(s.b[1]-s.a[1])/s.length,rot=Math.atan2(-dz,dx),h=7.3;
  b('lamps',x,z,h/2,.16,h,.16,0x747b7c);b('crossbars',x+dz*side*.58,z-dx*side*.58,h-.05,1.32,.105,.105,0x7b8182,Math.atan2(dx,dz));
  b('lampHeads',x+dz*side*1.19,z-dx*side*1.19,h-.07,.34,.16,.73,0x555c60,rot);b('lampGlass',x+dz*side*1.19,z-dx*side*1.19,h-.155,.26,.035,.52,0xf7e8bf,rot);
  if(mapped)stats.lamp=(stats.lamp||0)+1;
 }
 function stripe(s,d,offset,width,length){strip(paint,s,Math.max(0,d-length/2),Math.min(s.length,d+length/2),offset-width/2,offset+width/2,.247)}
 function addSign(type,x,z,rotation){
  b('signPosts',x,z,1.25,.07,2.5,.07,0x858789);
  if(!signs.has(type))signs.set(type,[]);
  signs.get(type).push({x,z,y:2.48,w:.64,h:.64,d:1,rot:rotation});
 }
 const roadFeature=new Set(['crosswalk','manhole','drain','arrow-straight','arrow-split','arrow-left']);
 for(const [kind,px,pz] of city.data.streetDetails?.features||[]){
  const n=city.nearest(px,pz,25);if(!n||n.d>Math.max(18,n.s.w/2+10))continue;
  const s=n.s,dx=(s.b[0]-s.a[0])/s.length,dz=(s.b[1]-s.a[1])/s.length,t=n.t*s.length,side=((-dz)*(px-n.x)+dx*(pz-n.z))>=0?1:-1,rot=Math.atan2(-dz,dx);
  if(roadFeature.has(kind)){
   if(n.d>s.w/2+4||roadPlaced.some(p=>p.kind===kind&&Math.hypot(n.x-p.x,n.z-p.z)<(kind==='crosswalk'?8:3)))continue;
   const q=at(s,t,kind==='drain'?side*(s.w/2-.25):kind.startsWith('arrow')?side*s.w*.25:clamp((px-n.x)*-dz+(pz-n.z)*dx,-s.w*.38,s.w*.38));
   if(kind==='crosswalk'){
    for(let k=-s.w/2+.35;k<s.w/2-.25;k+=.72)stripe(s,t,k,.39,2.8);
   }else if(kind==='manhole')b('manhole',q[0],q[1],.245,.69,.045,.69,0x555750);
   else if(kind==='drain')b('drain',q[0],q[1],.244,.43,.04,.75,0x454b4a,rot);
   else{let off=side*s.w*.25;stripe(s,t,off,.13,2.25);const a=at(s,t+1.14,off),l=at(s,t+.47,off-.4),r=at(s,t+.47,off+.4);paint.push(a[0],.248,a[1],l[0],.248,l[1],r[0],.248,r[1]);if(kind!=='arrow-straight')stripe(s,t-.3,off+side*.22,.42,.12)}
   roadPlaced.push({x:n.x,z:n.z,kind});stats[kind]=(stats[kind]||0)+1;continue;
  }
  let p=roadside(s,t,side,kind==='bin'?1.12:kind==='cabinet'?1.5:kind==='signal'?1.15:.62);
  if(!p&&kind==='signal')for(const offset of [2.2,3.1,4.5]){p=roadside(s,t,side,offset)||roadside(s,t,-side,offset);if(p)break}
  if(!p)continue;
  const {x,z}=p;
  if(nearPoint(x,z,kind==='utility'?4.2:kind==='lamp'?4:1.8,kind)||nearPoint(x,z,.7))continue;
  placed.push({...p,kind});
  if(kind==='utility'){const h=7.8+random()*1.8;b('poles',x,z,h/2,.24,h,.24,random()<.55?0x8e897b:0x79766e);b('crossbars',x,z,h-.24,1.62,.10,.13,0x626667,rot);for(const k of [-.65,0,.65])b('insulators',x+dx*k,z+dz*k,h-.09,.13,.23,.13,0xa6a19b);utilities.push({x,z,h,s,side,dx,dz});}
  else if(kind==='lamp'){lamp(p,s,side);continue}
  else if(kind==='bin'){b('bins',x,z,.61,.83,1.11,.72,random()<.65?0xb9a33e:0x677c59,rot);b('lids',x,z,1.19,.91,.12,.78,0x746637,rot);for(const k of [-1,1])b('wheels',x+dx*k*.33,z+dz*k*.33,.14,.19,.19,.19,0x303332);}
  else if(kind==='cabinet'){b('cabinets',x,z,.63,.73,1.22,.43,0x9b9f93,rot);b('coping',x,z,1.28,.8,.12,.48,0xbfc2b5,rot)}
  else if(kind==='signal'){b('signPosts',x,z,1.8,.1,3.6,.1,0x696e71);b('signalCases',x,z,3.6,.31,1.0,.27,0x242b2c,rot);for(const [name,y,c] of [['red',3.88,0x8d3129],['amber',3.58,0x8d7525],['green',3.28,0x51a766]])b(name,x+Math.sin(rot)*.16,z+Math.cos(rot)*.16,y,.19,.19,.045,c,rot);}
  else addSign(kind,x,z,rot);
  stats[kind]=(stats[kind]||0)+1;
 }
 // Connect only nearby, similarly aligned, same-side poles. Sagging aerial cables
 // are illustrative; Mapillary supplies pole positions, not cable topology.
 const links=new Set();
 for(let i=0;i<utilities.length;i++){
  const a=utilities[i];let best=null,bestD=Infinity;
  for(let j=0;j<utilities.length;j++){if(i===j)continue;const b=utilities[j],d=Math.hypot(b.x-a.x,b.z-a.z),long=(b.x-a.x)*a.dx+(b.z-a.z)*a.dz,lat=(b.x-a.x)*-a.dz+(b.z-a.z)*a.dx;if(d<9||d>62||long<5||Math.abs(lat)>Math.min(5,d*.22)||Math.abs(a.dx*b.dx+a.dz*b.dz)<.88||a.side!==b.side)continue;if(d<bestD){bestD=d;best=j}}
  if(best===null)continue;const key=[i,best].sort((x,y)=>x-y).join(':');if(links.has(key))continue;links.add(key);const b=utilities[best];
  for(const shift of [-.57,0,.57]){const ax=a.x+a.dx*shift,az=a.z+a.dz*shift,bx=b.x+b.dx*shift,bz=b.z+b.dz*shift,ay=city.heightAt(ax,az)+a.h-.1,by=city.heightAt(bx,bz)+b.h-.1;const point=t=>[ax+(bx-ax)*t,ay+(by-ay)*t-Math.sin(Math.PI*t)*Math.min(1.1,bestD*.019),az+(bz-az)*t];for(let k=0;k<8;k++)wires.push(...point(k/8),...point((k+1)/8))}
 }
 // Photo-informed original landscaping and property walls. Only place walls where
 // a mapped or illustrative building sits behind the frontage; protect junctions.
 const approach=new Set(['734010292','734011825','734011826','318952417']);
 const decorated=[];let walls=0,hotelTrees=0;
 for(const s of city.segments){
  const dx=(s.b[0]-s.a[0])/s.length,dz=(s.b[1]-s.a[1])/s.length,rot=Math.atan2(-dz,dx),hotel=approach.has(s.id);
  if(hotel)for(let t=6;t<s.length-4;t+=16)for(const side of [-1,1]){
   const p=roadside(s,t,side,1.95);if(!p||nearPoint(p.x,p.z,5))continue;
   if(decorated.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<8))continue;decorated.push(p);
   const {x,z}=p;
   if(hotelTrees%3===0)lamp(p,s,side,false);
   else{const h=3.1+random()*1.2;if(city.addTree(x,z,h+1.5,hotelTrees%5===0?'cypress':'broadleaf')){hotelTrees++;continue}b('trees',x,z,h/2,.18,h,.18,0x75654e);for(let k=0;k<4;k++){const a=k*1.57;b('treeCrowns',x+Math.cos(a)*.48,z+Math.sin(a)*.48,h+.35+(k===1?.55:0),1.5,2.3,1.65,[0x456943,0x657a42,0x6c884a,0x566e3e][k])}}
   hotelTrees++;
  }
  if(s.big||hotel||s.type==='service'||s.length<15)continue;
  for(let t=7;t<s.length-7;t+=14)for(const side of [-1,1]){
   const [x,z]=at(s,t,side*(s.w/2+2.0));if(city.data.landmark&&Math.hypot(x-city.data.landmark.x,z-city.data.landmark.z)<165||random()<.28||city.collides(x,z,.4)||otherRoad(city,s,x,z,2.4))continue;
   const behind=at(s,t,side*(s.w/2+6.7));if(!city.collides(...behind,3.5))continue;
   if(nearPoint(x,z,1.5)||decorated.some(q=>Math.hypot(q.x-x,q.z-z)<6))continue;
   const length=10.2,offset=side*(s.w/2+2.0);
   if([t-5.1,t+5.1].some(d=>otherRoad(city,s,...at(s,d,offset),1.2)||city.collides(...at(s,d,offset),.35)))continue;
   decorated.push({x,z});walls++;
   const gate=3.35,wall=(length-gate)/2;
   for(const sign of [-1,1]){const p=at(s,t+sign*(gate/2+wall/2),offset);b('walls',...p,1.04,wall,2.08,.27,0xe0ceb1,rot);const d=t+sign*(gate/2+wall/2),pts=[at(s,d-wall/2,offset-.15),at(s,d+wall/2,offset-.15),at(s,d+wall/2,offset+.15),at(s,d-wall/2,offset+.15)];const bb={pts,minX:Math.min(...pts.map(p=>p[0])),maxX:Math.max(...pts.map(p=>p[0])),minZ:Math.min(...pts.map(p=>p[1])),maxZ:Math.max(...pts.map(p=>p[1]))};city.buildings.add(bb,bb.minX,bb.minZ,bb.maxX,bb.maxZ);b('coping',...p,2.12,wall+.04,.11,.39,0xc9bca5,rot);}
   for(const k of [-5.1,-gate/2,gate/2,5.1]){const p=at(s,t+k,offset);b('pillars',...p,1.13,.37,2.26,.39,0xe4d7c1,rot);b('coping',...p,2.29,.46,.12,.49,0xd0c1a9,rot)}
   b('gates',x,z,.62,gate,1.24,.12,0x474b46,rot);b('gateBars',x,z,1.88,gate,.07,.145,0x454d49,rot);for(let k=-1.46;k<1.5;k+=.29){const p=at(s,t+k,offset);b('gateBars',...p,1.56,.035,.65,.07,0x414743,rot)}
  }
 }
 const steel=mat(0xffffff,.7,.28),stone=new T.MeshStandardMaterial({map:city.assets.concrete,color:0xffffff,roughness:.91}),dark=mat(0xffffff,.78);
 for(const name of ['poles','lamps','signPosts','trees','wheels','manhole'])instance(city.scene,cylinder,name==='trees'?dark:steel,sets[name]);
 for(const name of ['crossbars','insulators','lampHeads','bins','lids','cabinets','signalCases','drain','gates','gateBars'])instance(city.scene,box,dark,sets[name]);
 for(const name of ['walls','coping','pillars'])instance(city.scene,box,stone,sets[name]);
 for(const name of ['red','amber','green'])instance(city.scene,new T.SphereGeometry(.5,8,6),new T.MeshStandardMaterial({color:0xffffff,emissive:name==='green'?0x62ae55:0x000000,emissiveIntensity:name==='green'?.8:0,roughness:.5}),sets[name]);
 city.streetLampMaterial=new T.MeshStandardMaterial({color:0xffedcd,emissive:0xffe0a6,emissiveIntensity:.04,roughness:.38});instance(city.scene,box,city.streetLampMaterial,sets.lampGlass);
 instance(city.scene,new T.SphereGeometry(.5,9,7),mat(0xffffff,.99),sets.treeCrowns);
 for(const [type,objects] of signs){
  const t=canvasTexture((c,w,h)=>{const cx=w/2,cy=h/2;c.clearRect(0,0,w,h);if(type==='no-entry'){c.fillStyle='#df3c32';c.beginPath();c.arc(cx,cy,w*.47,0,Math.PI*2);c.fill();c.fillStyle='#fff';c.fillRect(w*.19,h*.43,w*.62,h*.14)}else if(type==='pedestrian-sign'){c.fillStyle='#215aa1';c.fillRect(w*.04,h*.04,w*.92,h*.92);c.fillStyle='#fff';c.beginPath();c.moveTo(cx,h*.13);c.lineTo(w*.12,h*.82);c.lineTo(w*.88,h*.82);c.fill();c.fillStyle='#202323';c.beginPath();c.arc(cx,h*.36,w*.065,0,Math.PI*2);c.fill();c.strokeStyle='#202323';c.lineWidth=w*.055;c.lineCap='round';c.beginPath();c.moveTo(cx,h*.45);c.lineTo(cx-w*.025,h*.61);c.lineTo(cx-w*.15,h*.76);c.moveTo(cx-w*.025,h*.61);c.lineTo(cx+w*.12,h*.76);c.moveTo(cx-w*.005,h*.48);c.lineTo(cx+w*.14,h*.54);c.moveTo(cx-w*.005,h*.48);c.lineTo(cx-w*.13,h*.57);c.stroke()}else{c.fillStyle='#ba3c32';c.beginPath();c.moveTo(cx,type==='yield'?h*.95:h*.04);c.lineTo(w*.04,type==='yield'?h*.12:h*.92);c.lineTo(w*.96,type==='yield'?h*.12:h*.92);c.closePath();c.fill();c.fillStyle='#f6eac8';c.beginPath();c.moveTo(cx,type==='yield'?h*.78:h*.20);c.lineTo(w*.19,type==='yield'?h*.22:h*.82);c.lineTo(w*.81,type==='yield'?h*.22:h*.82);c.closePath();c.fill();if(type!=='yield'){c.fillStyle='#292e30';c.font='bold 55px sans-serif';c.textAlign='center';c.fillText(type==='bump-sign'?'⌒':'↑',cx,h*.69)}}},128);
  instance(city.scene,new T.PlaneGeometry(1,1),new T.MeshStandardMaterial({map:t,alphaTest:.5,side:T.DoubleSide,roughness:.75}),objects);
 }
 if(wires.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(wires,3));city.scene.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0x4e4c44,transparent:true,opacity:.84})))}
 meshFrom(city.scene,paint,mat(0xe0d8bf));
 city.streetStats={...stats,placed:Object.values(stats).reduce((a,b)=>a+b,0),detected:city.data.streetDetails?.features?.length||0,wireSpans:links.size,illustrativeWalls:walls,hotelLandscaping:hotelTrees};
}
