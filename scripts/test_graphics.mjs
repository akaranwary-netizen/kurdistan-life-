import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {City} from '../src/world.js';
import {Driving,Traffic} from '../src/car.js';
// CPU-only regression: decode actual geometry and materials. Image decoding and
// the Canvas API are stubbed; this test is not a WebGL visual test.
global.self=globalThis;
global.Image=class {constructor(){this.width=1;this.height=1}set src(x){queueMicrotask(()=>this.onload?.())}};
global.createImageBitmap=async()=>({width:384,height:384,close(){}});
const fake=()=>new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})}, {get:(t,k)=>k in t?t[k]:()=>{}});
global.document={createElement:()=>({width:512,height:512,getContext:()=>fake()})};
global.ProgressEvent??=class{constructor(type,o){Object.assign(this,o);this.type=type}};
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const assets={},modelPaths={car:'saloon',traffic:'traffic',suv:'suv',pickup:'pickup',executive:'executive',cypress:'cypress',playerSUV:'player-suv'};
for(const [key,name] of Object.entries(modelPaths)){
 const b=fs.readFileSync(new URL('../public/models/'+name+'.glb',import.meta.url));const gltf=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');assets[key]=gltf.scene;
 const v=new T.Box3().setFromObject(gltf.scene).getSize(new T.Vector3());
 if(![v.x,v.y,v.z].every(n=>Number.isFinite(n)&&n>.01))throw Error('Invalid dimensions: '+name);
 console.log(name,'decoded',v.toArray().map(n=>n.toFixed(2)).join(' × '));
}
for(const key of ['concrete','asphalt','asphaltNormal','concreteNormal','paving','treeLeaves','treeBark','treeImpostor','ground','patchRoad','patchNormal','patchRough','brickPaving','brickNormal']){const t=new T.Texture({width:512,height:512});t.wrapS=t.wrapT=T.RepeatWrapping;assets[key]=t}
const dataDir=new URL('../public/data/',import.meta.url);
const data=JSON.parse(fs.readFileSync(new URL('shari-jwan.json',dataDir)));data.streetDetails=JSON.parse(fs.readFileSync(new URL('street-details.json',dataDir)));data.backdrop=JSON.parse(fs.readFileSync(new URL('sulaymaniyah.json',dataDir)));
data.overtureBuildings=JSON.parse(fs.readFileSync(new URL('overture-buildings.json',dataDir)));data.places=JSON.parse(fs.readFileSync(new URL('places.json',dataDir)));
const scene=new T.Scene(),city=new City(data,scene,assets),player=new Driving(city),traffic=new Traffic(city,20);
const camera=new T.PerspectiveCamera(62,390/844,.15,16000);camera.position.set(player.x+4,city.heightAt(player.x,player.z)+5,player.z+7);
city.updateVegetation(camera,1);city.updateArchitecture(camera,1);
let tris=0,bad=0,visibleTris=0;
scene.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;
 for(let i=0;i<p.count;i++)if(![p.getX(i),p.getY(i),p.getZ(i)].every(Number.isFinite)){bad++;break}
 if(o.isInstancedMesh&&o.instanceMatrix.array.some(v=>!Number.isFinite(v)))bad++;
 const n=(o.geometry.index?.count||p.count)/3*(o.count??1);tris+=n;if(o.visible)visibleTris+=n;
});
let jobs=0;for(let i=0;i<25;i++)if(city.makeJob(player.x,player.z))jobs++;
const start=[player.x,player.z];for(let i=0;i<180;i++){player.step(1/60,{gas:true},traffic.cars);traffic.step(1/60,player)}
const moved=Math.hypot(player.x-start[0],player.z-start[1]),badParking=traffic.parked.filter(p=>{const n=city.nearest(p.x,p.z,20);return !n||n.d<n.s.w/2+1.4}).length;
player.switchVehicle(1);const alternative=player.model.userData.detailed&&player.vehicleIndex===1;player.switchVehicle(0);
const stats={alternative,trees:city.treeStats,detailBuildings:city.detailedBuildings,parked:traffic.parked.length,parkedWithin120:traffic.parked.filter(p=>Math.hypot(p.x-start[0],p.z-start[1])<120).length,moving:traffic.list.filter(t=>t.route.length).length,visibleTris,allTris:tris,bad,badParking,jobs,moved,riggedWheels:player.model.userData.wheels.length};
console.log(JSON.stringify(stats,null,2));if(!alternative||bad||badParking||jobs<20||moved<2||stats.parked<15||stats.trees.broadleaf<20||stats.detailBuildings<5||stats.riggedWheels!==4)process.exitCode=1;
