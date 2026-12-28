import fs from 'node:fs';
import * as T from 'three';
import {City} from '../src/world.js';
import {Driving,Traffic} from '../src/car.js';
const fake=()=>new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})}, {get:(t,k)=>k in t?t[k]:()=>{}});
global.document={createElement:()=>({width:512,height:512,getContext:()=>fake()})};
const dir=new URL('../public/data/',import.meta.url);
const data=JSON.parse(fs.readFileSync(new URL('shari-jwan.json',dir)));data.streetDetails=JSON.parse(fs.readFileSync(new URL('street-details.json',dir)));data.backdrop=JSON.parse(fs.readFileSync(new URL('sulaymaniyah.json',dir)));
data.overtureBuildings=JSON.parse(fs.readFileSync(new URL('overture-buildings.json',dir)));data.places=JSON.parse(fs.readFileSync(new URL('places.json',dir)));
const scene=new T.Scene();const assetTex=()=>{const t=new T.Texture({width:512,height:512});t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const assets={concrete:assetTex(),asphalt:assetTex(),asphaltNormal:assetTex(),concreteNormal:assetTex(),paving:assetTex()};const city=new City(data,scene,assets);
const player=new Driving(city),traffic=new Traffic(city,16);
let triangles=0,meshes=0,bad=0;scene.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.count??1);const arr=o.geometry.attributes.position.array;if(arr.some(v=>!Number.isFinite(v)))bad++;if(o.isInstancedMesh&&o.instanceMatrix.array.some(v=>!Number.isFinite(v)))bad++}});
let jobs=0;for(let i=0;i<25;i++)if(city.makeJob(player.x,player.z))jobs++;
const initial={x:player.x,z:player.z,h:player.h};for(let i=0;i<180;i++){player.step(1/60,{gas:true},traffic.cars);traffic.step(1/60,player)}
const moved=Math.hypot(player.x-initial.x,player.z-initial.z);const routeViolations=city.segments.filter(s=>s.oneway===1&&city.node(s.b).links.some(q=>q.to===city.node(s.a))||s.oneway===-1&&city.node(s.a).links.some(q=>q.to===city.node(s.b))).length;
console.log(JSON.stringify({street:city.streetStats,roads:city.roadStats,spawn:initial,segments:city.segments.length,buildings:city.mapBuildings.length,synthetic:city.syntheticCount,meshes,triangles,bad,jobs,traffic:traffic.list.filter(t=>t.route.length).length,moved,speed:player.speed,routeViolations},null,2));
if(bad||jobs<20||moved<2||routeViolations||city.streetStats.placed<400)process.exitCode=1;
