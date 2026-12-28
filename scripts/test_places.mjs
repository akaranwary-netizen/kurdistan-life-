import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {City} from '../src/world.js';
import {routeToPlace,matches,placeName,categoryOf,categories} from '../src/places.js';
const fake=()=>new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),measureText:s=>({width:s.length*12})},{get:(t,k)=>k in t?t[k]:()=>{}});
global.document={createElement:()=>({width:512,height:512,getContext:()=>fake()})};
const read=name=>JSON.parse(fs.readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)));
const data=read('shari-jwan');data.streetDetails=read('street-details');data.backdrop=read('sulaymaniyah');data.places=read('places');data.overtureBuildings=read('overture-buildings');
const city=new City(data,new T.Scene(),{});
assert.equal(city.buildingStats.overture,1682);
assert.equal(city.buildingStats.total,1817);
assert.equal(city.syntheticCount,0);
assert.equal(city.architectureStats.palettes,8);
assert.equal(city.places.length,243);
assert.equal(new Set(city.places.map(p=>p.id)).size,243);
assert.equal(city.places.filter(p=>p.ckb).length,71);
assert.ok(city.places.every(p=>matches(p,placeName(p,'ckb'))&&matches(p,placeName(p,'en'))&&categories[categoryOf(p)]));
let maxGap=0,unreachable=[],longGap=[];
for(const p of city.places){const nav=routeToPlace(city,city.spawn.x,city.spawn.z,p);if(!nav){unreachable.push(p.name);continue}
 assert.ok(nav.route.length>0&&nav.route.flat().every(Number.isFinite));
 assert.ok(city.nearest(...nav.end).d<.01);
 maxGap=Math.max(maxGap,nav.gap);if(nav.gap>50)longGap.push([p.name,Math.round(nav.gap)]);
 for(let i=1;i<nav.route.length-1;i++){const a=city.graph.get(nav.route[i-1].join(','));assert.ok(a?.links.some(l=>l.to.key===nav.route[i].join(',')))}
}
console.log(JSON.stringify({stats:city.placeStats,unreachable,maxGap,longGap,signs:city.placeSigns.length},null,2));
assert.equal(unreachable.length,0);
assert.ok(city.placeSigns.length>=100);
