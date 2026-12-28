import * as T from 'three';

const ar=/[\u0600-\u06ff]/;
export function placeName(p,lang='en'){return (lang==='ckb'?p.ckb:p.en)||p.name}
export function normalize(s){return String(s||'').normalize('NFKD').toLowerCase().replace(/[\u064b-\u065f\u0670\u0640\u0300-\u036f]/g,'').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/ة/g,'ە').replace(/\s+/g,' ').trim()}
export function matches(p,q){const words=normalize(q).split(' '),hay=normalize([p.name,p.ckb,p.en,p.category,p.group].join(' '));return words.every(w=>hay.includes(w))}
export const categories={
 market:{en:'Markets',ckb:'مارکێتەکان',color:'#77d9a1',sign:'#245844'},
 food:{en:'Food & drink',ckb:'خواردنەوە و خواردن',color:'#f3ba79',sign:'#824b32'},
 shop:{en:'Shops',ckb:'فرۆشگاکان',color:'#9bc8e8',sign:'#25465a'},
 health:{en:'Health',ckb:'تەندروستی',color:'#f3a6a8',sign:'#346e61'},
 service:{en:'Services',ckb:'خزمەتگوزاری',color:'#bdb3f2',sign:'#454c57'},
 landmark:{en:'Landmarks',ckb:'شوێنە دیارەکان',color:'#f3d477',sign:'#635732'}
};
export function categoryOf(p){
 const c=p.category;
 if(/pharmacy|clinic|hospital|dentist|doctor|healthcare|optician|medical/.test(c)||p.group==='healthcare')return 'health';
 if(/^(supermarket|convenience|marketplace|greengrocer|grocery)$/.test(c))return 'market';
 if(/restaurant|cafe|fast_food|bakery|butcher|confectionery|ice_cream|food|bar|pastry/.test(c))return 'food';
 if(p.group==='tourism'||p.group==='leisure'||/^(place_of_worship|school|university|mall|community_centre)$/.test(c))return 'landmark';
 if(p.group==='shop')return 'shop';
 return 'service';
}
export function placeColor(p){return categories[categoryOf(p)].color}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
export function routeToPlace(city,x,z,p){
 const start=city.nearestNode(x,z);if(!start)return null;
 // Search the connected directed road network once, then choose the closest
 // reachable road segment to the actual POI rather than routing through walls.
 const cost=new Map([[start.key,0]]),prev=new Map(),queue=[[0,start]],done=new Set();
 while(queue.length){queue.sort((a,b)=>b[0]-a[0]);const [d,n]=queue.pop();if(done.has(n.key))continue;done.add(n.key);
  for(const {to,length} of n.links){const nd=d+length;if(nd<(cost.get(to.key)??Infinity)){cost.set(to.key,nd);prev.set(to.key,n);queue.push([nd,to])}}
 }
 let best=null;
 for(const s of city.roadGrid.near(p.x,p.z,100)){
  const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],t=limit(((p.x-s.a[0])*dx+(p.z-s.a[1])*dz)/s.length**2,0,1),end=[s.a[0]+dx*t,s.a[1]+dz*t],gap=distance(end,[p.x,p.z]);
  for(const [point,allowed,len] of [[s.a,s.oneway!==-1,s.length*t],[s.b,s.oneway!==1,s.length*(1-t)]]){
   const n=city.graph.get(point.join(','));if(!allowed||!n||!cost.has(n.key))continue;
   const metres=cost.get(n.key)+len,score=gap*100+metres*.01;
   if(!best||score<best.score)best={node:n,end,gap,score};
  }
 }
 if(!best)return null;const route=[best.node.p];let n=best.node;
 while(n!==start){n=prev.get(n.key);if(!n)return null;route.push(n.p)}
 route.reverse();if(distance(route.at(-1),best.end)>.2)route.push(best.end);
 return {place:p,end:best.end,route,gap:best.gap};
}
function inside(p,pts){let yes=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){let a=pts[i],b=pts[j];if((a[1]>p.z)!==(b[1]>p.z)&&p.x<(b[0]-a[0])*(p.z-a[1])/(b[1]-a[1])+a[0])yes=!yes}return yes}
function vertices(b){return b.pts||[[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]]}
function buildingSign(city,p,used){
 let best=null;
 for(const b of city.buildings.near(p.x,p.z,14)){
  const pts=vertices(b),mapped=!!b.pts,within=inside(p,pts),boxGap=Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),Math.max(b.minZ-p.z,0,p.z-b.maxZ));
  if(boxGap>(mapped?12:5))continue;
  const area=pts.reduce((v,a,i)=>{let q=pts[(i+1)%pts.length];return v+a[0]*q[1]-q[0]*a[1]},0);
  for(let i=0;i<pts.length;i++){
   const a=pts[i],q=pts[(i+1)%pts.length],dx=q[0]-a[0],dz=q[1]-a[1],len=Math.hypot(dx,dz);if(len<2.5)continue;
   const nx=(area>0?dz:-dz)/len,nz=(area>0?-dx:dx)/len;
   const w=Math.min(4.4,len-.4),t=limit(((p.x-a[0])*dx+(p.z-a[1])*dz)/len**2,w/2/len,1-w/2/len);
   const x=a[0]+dx*t+nx*.16,z=a[1]+dz*t+nz*.16,gap=distance([x,z],[p.x,p.z]);
   if(!within&&gap>(mapped?14:8))continue;
   const road=city.nearest(x,z,65);
   if(!road||road.d<road.s.w*.45||((road.x-x)*nx+(road.z-z)*nz)<-.5)continue;
   if(used.some(s=>distance([x,z],[s.x,s.z])<(w+s.w)*.48))continue;
   const score=gap+(mapped?0:10)+road.d*.08-(within?12:0);
   if(!best||score<best.score)best={x,z,nx,nz,w,h:.85,y:city.heightAt((b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2)+2.8,score,placement:mapped?'mapped-footprint':'approximate-building'};
  }
 }
 return best;
}
function roadsideSign(city,p,used){
 const r=city.nearest(p.x,p.z,45);if(!r||r.d>36)return null;
 const dx=(r.s.b[0]-r.s.a[0])/r.s.length,dz=(r.s.b[1]-r.s.a[1])/r.s.length,nx=-dz,nz=dx,side=((p.x-r.x)*nx+(p.z-r.z)*nz)>=0?1:-1;
 for(const shift of [0,-2.8,2.8,-5.6,5.6,-8.4,8.4]){
  const x=r.x+dx*shift+nx*side*(r.s.w/2+2.1),z=r.z+dz*shift+nz*side*(r.s.w/2+2.1),near=city.nearest(x,z,25);
  if(!near||near.d<near.s.w/2+1||city.collides(x,z,1.2)||used.some(s=>distance([x,z],[s.x,s.z])<2.9))continue;
  return {x,z,nx:-nx*side,nz:-nz*side,w:2.2,h:.63,y:city.heightAt(x,z)+1.65,placement:'roadside-reference'};
 }return null;
}
function drawSign(ctx,x,y,w,h,s){
 let bg=s.street?'#245949':categories[categoryOf(s.p)].sign;
 ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);ctx.fillStyle='#e2dacc';ctx.fillRect(x+4,y+4,w-8,2);ctx.fillRect(x+4,y+h-6,w-8,2);
 const main=s.p.ckb||s.p.name,other=s.p.en&&s.p.en!==main?s.p.en:s.p.ckb&&s.p.name!==main?s.p.name:null;
 const fit=(str,cy,size)=>{ctx.font='bold '+size+'px system-ui, Arial, sans-serif';const measured=ctx.measureText(str)?.width||str.length*size*.54;const actual=Math.min(size,size*(w-20)/Math.max(1,measured));ctx.font='bold '+Math.max(10,actual)+'px system-ui, Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.direction=ar.test(str)?'rtl':'ltr';ctx.fillStyle='#fff9e9';ctx.fillText(str,x+w/2,cy,w-16)};
 fit(main,y+h*(other?.36:.50),other?31:37);if(other)fit(other,y+h*.72,20);
}
export function buildPlaces(city){
 city.places=(city.data.places?.places||[]).map(p=>({...p,placement:'map-only'}));const signs=[];
 // Match footprints only where geographically plausible; all remaining entries
 // still exist as exact OSM points, never silently snap their map coordinates.
 for(const p of city.places){
  const s=buildingSign(city,p,signs)||roadsideSign(city,p,signs);if(!s)continue;p.placement=s.placement;signs.push({...s,p});
 }
 const streetNames=new Set();
 for(const s of city.segments.filter(s=>s.big&&s.length>24).sort((a,b)=>b.length-a.length)){
  if(streetNames.size>=15||streetNames.has(s.name)||!s.name||!/[A-Za-z\u0600-\u06ff]{3}/.test(s.name)||/local street|unnamed/i.test(s.name))continue;
  const p={name:s.name,ckb:s.ku!==s.name?s.ku:null,en:s.name,category:'street',group:'street',x:(s.a[0]+s.b[0])/2,z:(s.a[1]+s.b[1])/2};
  if(p.x<city.bounds[0]+10||p.x>city.bounds[2]-10||p.z<city.bounds[1]+10||p.z>city.bounds[3]-10)continue;
  const sign=roadsideSign(city,{...p,x:p.x+1},signs);if(sign){signs.push({...sign,p,street:true});streetNames.add(s.name)}
 }
 city.placeSigns=signs;city.placeStats={total:city.places.length,facade:city.places.filter(p=>p.placement==='mapped-footprint').length,approximate:city.places.filter(p=>p.placement==='approximate-building').length,roadside:city.places.filter(p=>p.placement==='roadside-reference').length,street:streetNames.size};
 // Atlas batches reduce texture bindings and draw calls. Signs are explicitly
 // modeled labels, not photographs of real businesses or claimed exact designs.
 const aw=1024,ah=512,cw=256,ch=64,batch=32,posts=[];
 for(let first=0;first<signs.length;first+=batch){
  const canvas=document.createElement('canvas');canvas.width=aw;canvas.height=ah;const ctx=canvas.getContext('2d'),pos=[],uv=[];
  for(const [i,s] of signs.slice(first,first+batch).entries()){
   const x=(i%4)*cw,y=Math.floor(i/4)*ch;drawSign(ctx,x,y,cw,ch,s);
   const x0=s.x-s.nz*s.w/2,z0=s.z+s.nx*s.w/2,x1=s.x+s.nz*s.w/2,z1=s.z-s.nx*s.w/2,lo=s.y-s.h/2,hi=s.y+s.h/2;
   const u0=(x+.5)/aw,u1=(x+cw-.5)/aw,v0=1-(y+ch-.5)/ah,v1=1-(y+.5)/ah;
   pos.push(x0,lo,z0,x1,lo,z1,x1,hi,z1,x0,lo,z0,x1,hi,z1,x0,hi,z0);uv.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);
   if(s.placement==='roadside-reference')posts.push(s);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshBasicMaterial({map:tex,side:T.FrontSide,toneMapped:false}));m.name='Sulaymaniyah named place signs';city.scene.add(m);
 }
 if(posts.length){const m=new T.InstancedMesh(new T.BoxGeometry(.075,1.6,.075),new T.MeshStandardMaterial({color:0x777b77,roughness:.8}),posts.length),dummy=new T.Object3D();
 posts.forEach((s,i)=>{dummy.position.set(s.x-s.nx*.08,city.heightAt(s.x,s.z)+.8,s.z-s.nz*.08);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)});m.name='Location reference sign posts';city.scene.add(m);}
}
