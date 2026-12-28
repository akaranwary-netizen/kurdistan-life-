import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

function seeded(n){return ()=>((n=(n*1664525+1013904223)>>>0)/4294967296)}
const Y=new T.Vector3(0,1,0);
function limb(parts,a,b,ra,rb){
 const v=b.clone().sub(a),g=new T.CylinderGeometry(rb,ra,v.length(),6,1,false);
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y,v.clone().normalize()));
 g.translate(...a.clone().add(b).multiplyScalar(.5).toArray());parts.push(g);
}
// Model natural branching and use the CC0 photographic leaf atlas as
// alpha-tested foliage, rather than opaque geometric blobs.
function broadleaf(seed){
 const r=seeded(seed),branches=[],cards=[],path=[new T.Vector3(0,0,0),new T.Vector3(.012,.27,-.014),new T.Vector3(-.014,.51,.016),new T.Vector3(.018,.73,0),new T.Vector3(.013,.91,.01)];
 for(let i=1;i<path.length;i++)limb(branches,path[i-1],path[i],.038*(1-(i-1)/5),.036*(1-i/5));
 const card=(p,scale,q)=>{const g=new T.PlaneGeometry(scale*.68,scale);g.rotateY(q);g.rotateX((r()-.5)*1.6);g.rotateZ((r()-.5)*1.7);g.translate(p.x,p.y,p.z);cards.push(g)};
 for(let j=0;j<12;j++){
  const a=j*2.399+r()*.5,h=.37+j*.033,rad=(.28+.085*r())*Math.sin(Math.PI*(h-.12)),base=new T.Vector3(0,h,0),elbow=new T.Vector3(Math.cos(a)*rad*.54,h+.09,Math.sin(a)*rad*.54),end=new T.Vector3(Math.cos(a)*rad,h+.17+r()*.06,Math.sin(a)*rad);
  limb(branches,base,elbow,.014,.009);limb(branches,elbow,end,.009,.003);
  for(let k=0;k<3;k++){
   const subAngle=a+(k-1)*.9,p=end.clone().add(new T.Vector3(Math.cos(subAngle)*(.065+r()*.07),.025+r()*.07,Math.sin(subAngle)*(.065+r()*.07)));
   limb(branches,end,p,.0035,.0008);
   for(let m=0;m<3;m++){const cp=p.clone().add(new T.Vector3((r()-.5)*.13,(r()-.5)*.11,(r()-.5)*.13));card(cp,.17+r()*.11,r()*Math.PI*2)}
  }
 }
 for(let i=0;i<18;i++){const a=i*2.399;card(new T.Vector3(Math.cos(a)*(.06+r()*.12),.87+r()*.10,Math.sin(a)*(.06+r()*.12)),.18+r()*.1,a)}
 const wood=mergeGeometries(branches),leaves=mergeGeometries(cards);[...branches,...cards].forEach(g=>g.dispose());return {wood,leaves};
}
function assetParts(template){
 if(!template)return [];
 template.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(template),v=bounds.getSize(new T.Vector3()),c=bounds.getCenter(new T.Vector3());
 if(v.y<.001)return [];
 const out=[];template.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;const g=o.geometry.clone();for(const name of ["position","normal","tangent"]){const a=g.getAttribute(name);if(a&&!(a.array instanceof Float32Array)){const v=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++){v[i*a.itemSize]=a.getX(i);v[i*a.itemSize+1]=a.getY(i);v[i*a.itemSize+2]=a.getZ(i);if(a.itemSize===4)v[i*a.itemSize+3]=a.getW(i)}g.setAttribute(name,new T.BufferAttribute(v,a.itemSize))}}g.applyMatrix4(o.matrixWorld);g.translate(-c.x,-bounds.min.y,-c.z);g.scale(1/v.y,1/v.y,1/v.y);const material=o.material.clone();material.roughness=Math.max(.8,material.roughness??1);material.metalness=0;out.push({g,material})});return out;
}
function batch(city,g,material,points,dynamic=false){
 if(!points.length)return null;
 const m=new T.InstancedMesh(g,material,points.length),dummy=new T.Object3D();
 points.forEach((p,i)=>{dummy.position.set(p.x,city.heightAt(p.x,p.z)+.055,p.z);dummy.rotation.y=p.rot;dummy.scale.set(p.h*p.w,p.h,p.h*p.w);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new T.Color().setScalar(.9+p.tint*.17))});
 m.instanceMatrix.needsUpdate=true;m.castShadow=true;m.receiveShadow=true;if(dynamic)m.frustumCulled=false;city.scene.add(m);return m;
}
export function createVegetation(city){
 const list=city.vegetation||[],assets=city.assets;city.treeStats={broadleaf:0,cypress:0,shrub:0};
 if(!assets.treeLeaves||!assets.treeBark)return;
 // Separate tiles allow the GPU to cull whole groups outside the camera.
 const tiles=new Map(),r=seeded(7521);
 for(const p of list){
  p.rot=r()*Math.PI*2;p.w=.8+r()*.35;p.tint=r();const kind=p.kind==='shrub'?'shrub':p.kind==='cypress'&&assets.cypress?'cypress':'broadleaf';
  city.treeStats[kind]++;
  const key=kind+':'+Math.floor(p.x/55)+':'+Math.floor(p.z/55);
  if(!tiles.has(key))tiles.set(key,{kind,points:[]});tiles.get(key).points.push(p);
 }
 const templates=[broadleaf(162),broadleaf(731)],wood=new T.MeshStandardMaterial({map:assets.treeBark,color:0xc9bdab,roughness:1}),leaf=new T.MeshStandardMaterial({map:assets.treeLeaves,color:0xc1d489,side:T.DoubleSide,alphaTest:.52,roughness:1,metalness:0});
 const cypress=assetParts(assets.cypress);
 const shrubParts=[];for(let n=0;n<37;n++){const a=n*2.399,rr=Math.sqrt(r())*.37,y=.22+r()*.50;const g=new T.PlaneGeometry(.25+r()*.12,.38+r()*.16);g.rotateY(a);g.rotateX((r()-.5)*1.4);g.translate(Math.cos(a)*rr,y,Math.sin(a)*rr);shrubParts.push(g)}const shrubGeo=mergeGeometries(shrubParts);shrubParts.forEach(g=>g.dispose());
 const billboard=assets.treeImpostor?new T.MeshStandardMaterial({map:assets.treeImpostor,alphaTest:.5,roughness:1,side:T.DoubleSide, color:0xffffff}):null;
 const billGeo=new T.PlaneGeometry(.65,1,1,1).translate(0,.5,0),farTiles=[];
 let i=0;
 for(const {kind,points} of tiles.values()){
  if(kind==='shrub'){batch(city,shrubGeo,leaf,points);continue}
  if(kind==='cypress'&&cypress.length){for(const part of cypress)batch(city,part.g,part.material,points);continue}
  const model=templates[i++%2],near=[batch(city,model.wood,wood,points),batch(city,model.leaves,leaf,points)].filter(Boolean);
  // Near trees are truly 3D. Far tree cards are rendered from the original
  // detailed Poly Haven CC0 tree, avoiding millions of repeated triangles.
  if(billboard&&!points.every(p=>p.kind==='shrub')){
   const far=batch(city,billGeo,billboard,points,true);far.castShadow=false;far.visible=false;
   farTiles.push({points,near,far,x:points.reduce((a,p)=>a+p.x,0)/points.length,z:points.reduce((a,p)=>a+p.z,0)/points.length})
  }
 }
 const dummy=new T.Object3D();let lastX=Infinity,lastZ=Infinity,lastQuality=-1;
 city.updateVegetation=(camera,quality)=>{if(Math.hypot(camera.position.x-lastX,camera.position.z-lastZ)<.65&&quality===lastQuality)return;lastX=camera.position.x;lastZ=camera.position.z;lastQuality=quality;const threshold=quality===2?110:quality===1?78:55;
  for(const tile of farTiles){const dist=Math.hypot(tile.x-camera.position.x,tile.z-camera.position.z),useFar=dist>threshold;
   for(const m of tile.near)m.visible=!useFar;
   tile.far.visible=useFar;if(useFar){tile.points.forEach((p,i)=>{dummy.position.set(p.x,city.heightAt(p.x,p.z)+.055,p.z);dummy.rotation.set(0,Math.atan2(camera.position.x-p.x,camera.position.z-p.z),0);dummy.scale.set(p.h*p.w,p.h,p.h*p.w);dummy.updateMatrix();tile.far.setMatrixAt(i,dummy.matrix)});tile.far.instanceMatrix.needsUpdate=true}
  }
 };
}
