import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const mat=(color,roughness=.55,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const glass=[0x2686b0,0x2b8ab4,0x2178a4,0x2d8eb9,0x2784af].map(c=>new T.MeshPhysicalMaterial({color:c,roughness:.19,metalness:.39,clearcoat:.7,clearcoatRoughness:.20,envMapIntensity:1.07}));
const cream=mat(0xded9c4,.49,.11), pale=mat(0xf2e8d4,.48,.14), dark=mat(0x2d4652,.45,.24), aluminum=mat(0xa6b9bb,.37,.55);
const podGlass=new T.MeshPhysicalMaterial({color:0x174e70,metalness:.45,roughness:.15,clearcoat:.7,envMapIntensity:1.3});
const N=56;
const profile=[[5,18.1,19.4,0],[13,16.5,18.6,.15],[23,15.4,17.2,.45],[48,16.1,17.7,1.1],[77,15.5,17.0,1.6],[102,14.1,15.6,2.3],[118,12.1,13.6,3.3],[126,10.9,12.3,4.1]];
function section(y){let i=0;while(i<profile.length-2&&profile[i+1][0]<y)i++;const a=profile[i],b=profile[i+1],t=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);return [1,2,3].map(k=>T.MathUtils.lerp(a[k],b[k],t))}
function point(y,a,offset=0){const [x,z,shift]=section(y);const cs=Math.cos(a),sn=Math.sin(a);return [shift+Math.sign(cs)*Math.pow(Math.abs(cs),.82)*(x+offset),y,Math.sign(sn)*Math.pow(Math.abs(sn),.82)*(z+offset)]}
function appendQuad(p,a,b,c,d){p.push(...a,...b,...c,...a,...c,...d)}
function mesh(positions,material,parent,name){if(!positions.length)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();const m=new T.Mesh(g,material);m.name=name||'';parent.add(m);return m}
function loftBand(p,y1,y2,a1,a2,offset=0){appendQuad(p,point(y1,a1,offset),point(y2,a1,offset),point(y2,a2,offset),point(y1,a2,offset))}
function box(g,m,w,h,d,x,y,z){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o}
function lathe(g,m,points,x,y,z){const obj=new T.Mesh(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),64),m);obj.position.set(x,y,z);g.add(obj);return obj}
function cylinder(g,m,r1,r2,h,x,y,z){const o=new T.Mesh(new T.CylinderGeometry(r1,r2,h,48),m);o.position.set(x,y,z);g.add(o);return o}
function textSign(parent,label,x,y,z,w,h){
 const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#e5e0d5';ctx.fillRect(0,0,1024,256);ctx.fillStyle='#233b4a';ctx.textAlign='center';ctx.font='bold 69px Georgia';ctx.fillText(label,512,115);ctx.font='43px Arial';ctx.fillText('S U L A I M A N I',512,184);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tex,roughness:.78}));m.position.set(x,y,z);parent.add(m)
}
// Custom hand-built exterior informed by public photos and the OSM tower footprint.
// No downloaded hotel/game model or photographic facade is copied.
export function buildHotel(city){
 const data=city.data.landmark;if(!data)return;
 const group=new T.Group();group.name='Grand Millennium Sulaimani — Shari Jwan';group.position.set(data.x,city.heightAt(data.x,data.z),data.z);
 // Main entry faces the SE approach road; the broad glass elevations run
 // between sculpted pale side fins and recessed bands of room balconies.
 group.rotation.y=.57;city.scene.add(group);city.hotel=group;
 const panes=glass.map(()=>[]),slabs=[],mullions=[],fins=[],balconies=[],backing=[];
 const floors=Array.from({length:34},(_,i)=>8+i*3.43);floors.push(126);
 for(let j=0;j<floors.length-1;j++){
  const y=floors[j],Y=floors[j+1];
  for(let i=0;i<N;i++){
   const a=i/N*2*Math.PI,b=(i+1)/N*2*Math.PI,mid=(a+b)/2;
   const side=Math.abs(Math.sin(mid))<.44;
   if(side){loftBand(backing,y,Y,a,b,-1.65);loftBand(balconies,y,y+.17,a,b,.12)}
   else {const k=(i%11===5)?2:(i%9===0?1:((j*71+i*17)%23===0?3:0));loftBand(panes[k],y,Y,a,b,0)}
   loftBand(slabs,y,y+.13,a,b,.19);
   if(!side)loftBand(mullions,y,Y,a-.0018,a+.0018,.10);
  }
 }
 // Shaped external limestone fins: the distinctive pale vertical ribs.
 // Their positions follow the taper and the upper convergence of the tower.
 for(const side of [0,Math.PI])for(const theta of [side-.45,side+.45]){
  for(let y=7;y<126;y+=1.8){
   const Y=Math.min(y+1.8,126),w=.115+(y<20?.07:0)+(y>112?.06:0);
   loftBand(fins,y,Y,theta-w,theta+w,1.35);
   appendQuad(fins,point(y,theta-w,0),point(Y,theta-w,0),point(Y,theta-w,1.35),point(y,theta-w,1.35));
   appendQuad(fins,point(y,theta+w,1.35),point(Y,theta+w,1.35),point(Y,theta+w,0),point(y,theta+w,0));
  }
 }
 // Sloped glass podium transitions into the tower.
 for(let i=0;i<N;i++){const a=i/N*6.283185,b=(i+1)/N*6.283185;
  const lower=theta=>[Math.cos(theta)*19.4,6,Math.sin(theta)*20.7];
  appendQuad(panes[i%panes.length],lower(a),point(22,a),point(22,b),lower(b));
 }
 glass.forEach((m,i)=>{m.side=T.DoubleSide;mesh(panes[i],m,group,'Reflective curtain wall')});
 for(const [p,m,name] of [[slabs,aluminum,'Floor spandrels'],[mullions,dark,'Window mullions'],[fins,cream,'Curving structural fins'],[balconies,pale,'Balcony edges'],[backing,dark,'Recessed side walls']]){m.side=T.DoubleSide;mesh(p,m,group,name)}
 // Upper cream shoulder, neck and circular revolving restaurant.
 const broadRibs=[];for(const theta of [0.58,Math.PI-.58,Math.PI+.58,-.58]){
  for(let y=6;y<124;y+=1.8){const Y=Math.min(y+1.8,124),halfWidth=.095+(y>108?.055:0);loftBand(broadRibs,y,Y,theta-halfWidth,theta+halfWidth,.72);
  appendQuad(broadRibs,point(y,theta-halfWidth,0),point(Y,theta-halfWidth,0),point(Y,theta-halfWidth,.72),point(y,theta-halfWidth,.72));
  appendQuad(broadRibs,point(y,theta+halfWidth,.72),point(Y,theta+halfWidth,.72),point(Y,theta+halfWidth,0),point(y,theta+halfWidth,0));}}
 mesh(broadRibs,pale,group,'Pale exterior structural pilasters');
 const roof=lathe(group,cream,[[0,0],[12.5,0],[12.7,1.8],[11,4],[7.8,7],[5.5,8],[0,8]],4.1,123,0);
 lathe(group,aluminum,[[0,0],[5.6,0],[7.6,1.2],[11.8,2.4],[15.3,5.0],[16.0,7.0],[16.1,7.8]],4.1,128,0);
 cylinder(group,podGlass,16.08,16.02,4.2,4.1,137.9,0);
 cylinder(group,aluminum,16.45,16.45,.45,4.1,135.75,0);
 cylinder(group,aluminum,16.45,16.45,.65,4.1,140.35,0);
 lathe(group,cream,[[16.4,0],[15.5,1.0],[13.8,2.2],[11.3,3.2],[7.2,4.2],[2.0,4.8],[0,4.8]],4.1,140.65,0);
 const vertical=[];for(let i=0;i<64;i++){const a=i/64*2*Math.PI;const x=4.1+Math.cos(a)*16.14,z=Math.sin(a)*16.14;const g=new T.BoxGeometry(.12,4.18,.13);g.translate(x,137.85,z);vertical.push(g)}
 group.add(new T.Mesh(mergeGeometries(vertical),aluminum));vertical.forEach(g=>g.dispose());
 cylinder(group,dark,1.65,2.25,1.35,4.1,145.55,0);
 cylinder(group,aluminum,.14,.25,4.2,4.1,147.9,0);
 cylinder(group,cream,.7,.7,.19,4.1,149.85,0);
 const beacon=new T.Mesh(new T.SphereGeometry(.24,12,8),new T.MeshStandardMaterial({color:0xe04c38,emissive:0x8c2518,emissiveIntensity:.5}));beacon.position.set(4.1,150,0);group.add(beacon);
 // Low glass base and stone plinth within the mapped footprint.
 cylinder(group,cream,20.7,20.8,.7,0,6.1,0);cylinder(group,podGlass,20.3,20.3,5.9,0,3.05,0);
 const columns=[];for(let i=0;i<28;i++){const a=i/28*6.283185;const g=new T.CylinderGeometry(.18,.18,5.8,8);g.translate(Math.cos(a)*20.35,3.08,Math.sin(a)*20.35);columns.push(g)}
 group.add(new T.Mesh(mergeGeometries(columns),aluminum));columns.forEach(g=>g.dispose());
 city.registerPolygon(data.footprint);
 // The circular drop-off is in the OSM roads. Add an approximated fountain,
 // landscaping and a hotel name on the entrance side (not collision geometry in the drive lane).
 const plaza=new T.Group();plaza.position.set(85.2,city.heightAt(85.2,37.7),37.7);city.scene.add(plaza);
 const stone=mat(0xa9a398,.8),water=new T.MeshPhysicalMaterial({color:0x428c9b,metalness:.24,roughness:.13,clearcoat:1});
 cylinder(plaza,stone,8.5,8.7,.5,0,.29,0);cylinder(plaza,water,7.9,7.9,.13,0,.55,0);
 const jets=[];for(let i=0;i<13;i++){const a=i/13*Math.PI*2;const x=Math.sin(a)*2.8,z=Math.cos(a)*2.8;const points=[];for(let j=0;j<=14;j++){const t=j/14;points.push(new T.Vector3(x*(1+t*.85),.7+Math.sin(t*Math.PI)*3.4,z*(1+t*.85)))}const c=new T.CatmullRomCurve3(points);jets.push(new T.TubeGeometry(c,14,.033,5,false))}
 plaza.add(new T.Mesh(mergeGeometries(jets),new T.MeshStandardMaterial({color:0xc4e4e7,roughness:.15,metalness:.15,transparent:true,opacity:.86})));jets.forEach(g=>g.dispose());
 city.registerBuilding(85.2,37.7,13,13);
 const palmTrunk=mat(0x786048,.89),leaf=mat(0x4f7840,.88);
 leaf.side=T.DoubleSide;
 function palm(x,z,size){if(city.collides(x,z,.5))return;const o=new T.Group();o.position.set(x,city.heightAt(x,z),z);city.scene.add(o);
  const trunk=cylinder(o,palmTrunk,.18,.28,3.5*size,0,1.75*size,0);const foliage=[];
  for(let i=0;i<13;i++){const a=i/13*Math.PI*2;const dx=Math.cos(a),dz=Math.sin(a),h=3.5*size;for(let j=0;j<8;j++){const t=j/8,u=(j+1)/8,p=v=>[dx*v*2.8*size,h+Math.sin(v*Math.PI)*.85*size-v*v*.9*size,dz*v*2.8*size],w=v=>Math.sin(v*Math.PI)*.31*size;const p1=p(t),p2=p(u);appendQuad(foliage,[p1[0]-dz*w(t),p1[1],p1[2]+dx*w(t)],[p2[0]-dz*w(u),p2[1],p2[2]+dx*w(u)],[p2[0]+dz*w(u),p2[1],p2[2]-dx*w(u)],[p1[0]+dz*w(t),p1[1],p1[2]-dx*w(t)])}}
  mesh(foliage,leaf,o,'Palm fronds');
 }
 for(const [x,z,s] of [[73,29,.9],[96,27,.92],[72,45,.84],[98,47,.85],[112,70,1.15],[121,81,1.15],[129,93,1.1],[139,105,1.1]])palm(x,z,s);
 const signage=new T.Group();signage.position.set(103,city.heightAt(103,20),20);signage.rotation.y=.57;city.scene.add(signage);box(signage,cream,12,2.45,.7,0,7,0);textSign(signage,'GRAND MILLENNIUM',0,7,.36,11.8,2.25);
 return group
}
