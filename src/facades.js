import * as T from 'three';

// Original architectural patterns informed by Bakhtiari / Shari Jwan street
// references. The footprints are mapped; facade appearance is illustrative.
const themes=[
 {name:'limestone',wall:'#ddc4a0',trim:'#f3e3c5',accent:'#97744f',glass:'#365867',frame:'#68594d',roof:0xc2afa0,stone:true},
 {name:'white-villa',wall:'#e5e0d8',trim:'#f7f1e5',accent:'#b76e79',glass:'#48636a',frame:'#44494b',roof:0xc7c3b9},
 {name:'sandstone',wall:'#bca287',trim:'#ddc4a6',accent:'#8a6b53',glass:'#324953',frame:'#61544a',roof:0xb7a38e,stone:true},
 {name:'modern-ivory',wall:'#ddd8c5',trim:'#f0ece2',accent:'#4c7273',glass:'#365761',frame:'#4e5554',roof:0xbabcb3},
 {name:'warm-peach',wall:'#d6a890',trim:'#eed6ba',accent:'#a96347',glass:'#435c6a',frame:'#69524d',roof:0xbda095},
 {name:'pale-olive',wall:'#c3c1a1',trim:'#e4dcca',accent:'#597b63',glass:'#354d50',frame:'#52574c',roof:0xb2b2a1},
 {name:'concrete-blue',wall:'#b1bdc2',trim:'#d9dfe0',accent:'#3f7896',glass:'#294b5c',frame:'#414e55',roof:0x9fabb0},
 {name:'red-brick',wall:'#a68770',trim:'#d3baa0',accent:'#835b49',glass:'#43545a',frame:'#51463d',roof:0xa99582,brick:true}
];
const tile=256,atlasSize=2048;
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
function rng(seed){let a=seed>>>0;return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296}}
const hex=s=>parseInt(s.slice(1),16);
const pick=(a,r)=>a[Math.floor(r()*a.length)];
const themesFor=[0,1,2,3,4,5,6,7,0,1,2,3,4,6,0,1,3,5,0,2];
export function facadeTheme(id){return themes[themesFor[hash(id)%themesFor.length]]}
export function isDetailedFootprint(city,pts,height,id){
 return height>=2.8&&height<=65&&pts.length>=3&&!id?.startsWith('156013928')&&!id?.startsWith('156013929');
}
const pointInside=(x,z,pts)=>{let yes=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes}return yes};
function makeAtlas(city){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=atlasSize;const c=canvas.getContext('2d');
 const photo=city.assets.concrete?.image,brick=city.assets.buildingBrick?.image,plaster=city.assets.buildingPlaster?.image;
 for(const [row,t] of themes.entries())for(let v=0;v<8;v++){
  const r=rng(8731+row*251+v*73),X=v*tile,Y=row*tile,S=tile;
  c.save();c.translate(X,Y);c.beginPath();c.rect(0,0,S,S);c.clip();
  c.fillStyle=t.wall;c.fillRect(0,0,S,S);
  const texture=t.brick?brick||photo:t.stone?brick||photo:plaster||photo;
  if(texture){c.globalAlpha=t.brick?.48:t.stone?.24:.11;c.drawImage(texture,0,0,S,S);c.globalAlpha=1}
  // Layer subtle, irregular dust and weathering into photo-based walls.
  for(let n=0;n<420;n++){c.fillStyle=r()<.55?'rgba(43,35,27,.035)':'rgba(255,244,220,.045)';c.fillRect(r()*S,r()*S,1+r()*8,1+r()*3)}
  if(t.stone||t.brick){const pitch=t.brick?17:40;c.strokeStyle='rgba(76,60,45,.22)';c.lineWidth=t.brick?.75:1.2;for(let y=0;y<=S;y+=pitch){c.beginPath();c.moveTo(0,y);c.lineTo(S,y);c.stroke();for(let x=(y/pitch%2?36:0);x<S;x+=t.brick?55:92){c.beginPath();c.moveTo(x,y);c.lineTo(x,y+pitch);c.stroke()}}}
  const band=(x,y,w,h,col=t.trim)=>{c.fillStyle='rgba(47,37,28,.20)';c.fillRect(x+2,y+3,w,h);c.fillStyle=col;c.fillRect(x,y,w,h);c.fillStyle='rgba(255,255,255,.18)';c.fillRect(x,y,w,2)};
  const pane=(x,y,w,h,commercial=false,grille=false)=>{
   c.fillStyle='rgba(37,31,26,.24)';c.fillRect(x+6,y+8,w+3,h+4);c.fillStyle='#59554c';c.fillRect(x-4,y-4,w+8,h+8);c.fillStyle=t.frame;c.fillRect(x,y,w,h);
   const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#7fa2b0');g.addColorStop(.24,'#5c7987');g.addColorStop(.50,t.glass);g.addColorStop(.80,'#2e373c');g.addColorStop(1,'#45545b');c.fillStyle=g;c.fillRect(x+4,y+4,w-8,h-8);
   c.save();c.beginPath();c.rect(x+4,y+4,w-8,h-8);c.clip();
   // Reflected sky and neighboring building silhouettes.
   c.fillStyle='rgba(207,229,225,.09)';c.fillRect(x+4,y+4,w-8,h*.35);c.fillStyle='rgba(32,49,53,.22)';for(let i=0;i<4;i++){const bw=w*(.12+r()*.17),bh=h*(.09+r()*.21);c.fillRect(x+r()*(w-bw),y+h*.78-bh,bw,bh)}
   if(commercial){c.fillStyle='rgba(235,218,181,.25)';c.fillRect(x+6,y+h*.48,w-12,h*.48);for(let j=0;j<3;j++){c.fillStyle='#6d6151';c.fillRect(x+8,y+h*(.53+j*.13),w-16,3);for(let k=0;k<9;k++){c.fillStyle=pick(['#ad8b58','#749694','#a78c68','#9c7163','#cbc0a2','#687366'],r);c.globalAlpha=.62;c.fillRect(x+9+k*(w-18)/9,y+h*(.53+j*.13)-5-r()*8,Math.max(3,(w-22)/12),8+r()*5);c.globalAlpha=1}}}
   else if(r()<.8){const cw=w*(.22+r()*.16);c.fillStyle='rgba(235,217,177,.55)';c.fillRect(x+4,y+5,cw,h-10);for(let j=0;j<6;j++){c.fillStyle='rgba(79,67,53,.20)';c.fillRect(x+4+j*cw/6,y+5,1.3,h-10)}if(r()<.65)c.fillRect(x+w-cw-4,y+5,cw,h-10)}
   c.restore();c.fillStyle=t.frame;c.fillRect(x+w*.49-2,y,4,h);c.fillRect(x,y+h*.57-2,w,4);
   c.fillStyle='#b7b5ab';c.fillRect(x+4,y+4,w-8,2);c.fillRect(x+4,y+4,2,h-8);
   if(grille){c.fillStyle='rgba(44,47,45,.78)';for(let j=1;j<7;j++)c.fillRect(x+j*w/7-1,y,2,h);c.fillRect(x,y+h*.32,w,3);c.fillRect(x,y+h*.70,w,3)}
   if(!commercial)band(x-8,y+h+5,w+16,7);
  };
  // A consistent lintel and floor split but varied window/door placements.
  if(v===0||v===1){band(0,0,S,8);if(v===0){pane(73,52,110,135,false,row%3===1);if(row===1||row===3||row===6){band(62,42,132,9,t.accent);band(58,48,6,149,t.accent);band(192,48,6,149,t.accent)}}else{pane(56,22,144,180,false,false);band(15,201,226,11,t.trim);c.fillStyle=t.accent;c.fillRect(12,213,232,19)}}
  if(v===2){band(0,0,S,7);pane(31,56,81,132,false,row%2===0);pane(144,56,81,132,false,row%2===0);band(0,236,S,10)}
  if(v===3){band(0,0,S,8);c.fillStyle=t.accent;c.fillRect(0,0,23,S);pane(69,53,118,141,false,true);for(let n=0;n<9;n++){c.fillStyle='rgba(65,50,32,.035)';c.fillRect(228-r()*7,10+r()*230,2,30)}}
  if(v===4){ // Realistic home entrance or rolling garage gate.
   band(0,1,S,9);band(0,228,S,28,t.accent);
   c.fillStyle='#71665c';c.fillRect(17,38,222,203);c.fillStyle=t.frame;c.fillRect(23,43,210,198);
   c.fillStyle=row%3===0?'#797d71':row%3===1?'#ada49b':'#6a777a';c.fillRect(29,49,198,190);
   for(let y=52;y<236;y+=9){c.fillStyle='rgba(24,29,25,.20)';c.fillRect(29,y,198,2);c.fillStyle='rgba(255,255,255,.12)';c.fillRect(29,y+2,198,1)}
   c.fillStyle='#424744';c.fillRect(126,49,4,191);c.fillRect(114,143,4,21);c.fillRect(136,143,4,21);band(13,29,230,10);
  }
  if(v===5||v===6){ // Ground-floor stores: deep windows or metal shutter.
   c.fillStyle=t.accent;c.fillRect(0,0,S,49);band(0,0,S,9,t.trim);c.fillStyle='#4b5350';c.fillRect(8,50,240,206);
   if(v===5){pane(13,57,150,188,true,false);pane(170,57,72,188,true,false);c.fillStyle='#c7bca7';c.fillRect(205,156,4,36)}
   else{c.fillStyle='#999d97';c.fillRect(13,57,230,188);for(let y=60;y<244;y+=8){c.fillStyle='#737a75';c.fillRect(13,y,230,2);c.fillStyle='#b6b9b1';c.fillRect(13,y+2,230,1)}}
   c.fillStyle='#ac9e8b';c.fillRect(0,249,S,7);
  }
  if(v===7){ // Blank side wall, modest vertical detail and varied foundation.
   band(0,0,S,8);c.fillStyle='rgba(68,55,45,.12)';c.fillRect(22,0,2,S);c.fillRect(S-24,0,2,S);c.fillStyle='rgba(65,53,39,.12)';c.fillRect(0,241,S,15);
  }
  // Bottom dust line and restrained drainage streaks.
  c.fillStyle='rgba(56,41,27,.08)';c.fillRect(0,246,S,10);for(let j=0;j<13;j++){c.fillStyle='rgba(61,45,31,'+(r()*.055)+')';c.fillRect(r()*S,0,1+r()*2,38+r()*S*.5)}
  c.restore();
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;tex.minFilter=T.LinearMipmapLinearFilter;return tex;
}

export function detailMappedBuildings(city,{instance}){
 const atlas=makeAtlas(city),surface=new T.MeshStandardMaterial({map:atlas,roughness:.81,metalness:0,side:T.DoubleSide}),batches=new Map();
 const trim=[],balcony=[],rail=[],awnings=[],ac=[],vents=[],tanks=[],roofboxes=[],pipes=[],glassRail=[];let count=0,panels=0,storefronts=0,roofDetails=0;const themesUsed=new Set();
 const box=new T.BoxGeometry(1,1,1),db=city.data.places?.places||[];
 for(const [height,pts,id,kind,meta={}] of city.data.buildings){
  if(!isDetailedFootprint(city,pts,height,id)||meta.kanariStyle==='construction')continue;
  const minX=Math.min(...pts.map(p=>p[0])),maxX=Math.max(...pts.map(p=>p[0])),minZ=Math.min(...pts.map(p=>p[1])),maxZ=Math.max(...pts.map(p=>p[1]));
  const x=(minX+maxX)/2,z=(minZ+maxZ)/2,w=maxX-minX,d=maxZ-minZ;
  if(w<2||d<2||w>170||d>170)continue;
  const r=rng(hash(id)),t=facadeTheme(id),row=themes.indexOf(t),base=city.heightAt(x,z),floors=Math.max(1,Math.min(19,meta.floors||Math.round(height/3.12))),fh=height/floors;
  const area2=pts.reduce((n,p,i)=>{const q=pts[(i+1)%pts.length];return n+p[0]*q[1]-q[0]*p[1]},0),sign=area2>=0?1:-1,actualArea=Math.abs(area2)/2;
  count++;themesUsed.add(t.name);
  const nearby=db.filter(p=>p.x>=minX-5&&p.x<=maxX+5&&p.z>=minZ-5&&p.z<=maxZ+5&&(p.group==='shop'||p.group==='amenity'&&/restaurant|cafe|fast_food|pharmacy|marketplace|clinic/.test(p.category)));
  const commercial=nearby.length>0||/commercial|retail|restaurant|office/.test(kind||'');const villa=(!commercial&&floors<=3&&hash(id+'villa')%5<=1);
  const bucket=Math.floor(x/130)+','+Math.floor(z/130);if(!batches.has(bucket))batches.set(bucket,{p:[],uv:[]});const mesh=batches.get(bucket);
  const roofHasProps=actualArea>36&&w>4&&d>4;
  for(let j=0;j<pts.length;j++){
   if(meta.kanariStyle&&meta.kanariStyle!=='mosque'&&j===meta.kanariFront||meta.salimStyle&&(meta.salimStyle!=='mixed'||j===meta.salimFront))continue;
   const a=pts[j],b=pts[(j+1)%pts.length],dx0=b[0]-a[0],dz0=b[1]-a[1],len=Math.hypot(dx0,dz0);if(len<.45)continue;
   const dx=dx0/len,dz=dz0/len,nx=sign*dz,nz=-sign*dx,rot=Math.atan2(-dz,dx);
   const point=(along,off=0)=>({x:a[0]+dx*along+nx*off,z:a[1]+dz*along+nz*off});
   const add=(arr,along,off,y,W,H,D,col)=>{const p=point(along,off);arr.push({...p,y:base+y-city.heightAt(p.x,p.z),w:W,h:H,d:D,c:col,rot})};
   const middle=point(len*.5,.5),road=city.nearest(middle.x,middle.z,32);
   const front=road&&road.d<24&&((road.x-middle.x)*nx+(road.z-middle.z)*nz)>0.9;
   const blocked=city.collides(middle.x+nx*.8,middle.z+nz*.8,.15);
   const street=front&&!blocked;
   const commercialFront=street&&commercial&&len>4.1;
   const hiDetail=street&&road.d<15;
   if(hiDetail&&len>3.4){
    add(trim,len*.5,.07,.28,len,.45,.16,hex(t.accent));
    if(villa){for(const end of [.22,len-.22])add(trim,end,.10,height/2,.31,height,.20,hex(t.trim));if(floors>1)add(trim,len*.5,.11,fh-.09,len,.20,.34,hex(t.accent))}
   }
   const bays=Math.max(1,Math.min(30,Math.round(len/(commercialFront?4.1:3.25)))),cw=len/bays;
   for(let f=0;f<floors;f++)for(let k=0;k<bays;k++){
    const along=(k+.5)*cw,bal=(street&&f>0&&cw>2.0&&(row===1||row===3||row===4||r()<.30)),shop=f===0&&commercialFront;
    let variant=shop?(r()<.88?5:6):f===0&&street&&k===Math.floor(bays/2)&&!commercial?4:blocked||cw<1.4?7:bal?1:!street&&r()<.55?7:pick([0,0,2,3],r);
    // Facade surfaces are generated at local metre scale instead of a single repeated texture.
    const p0=point(k*cw,.035),p1=point((k+1)*cw,.035),lo=base+f*fh,hi=base+(f+1)*fh;
    const u0=(variant*tile+2)/atlasSize,u1=((variant+1)*tile-2)/atlasSize,v0=1-((row+1)*tile-2)/atlasSize,v1=1-(row*tile+2)/atlasSize;
    mesh.p.push(p0.x,lo,p0.z,p1.x,lo,p1.z,p1.x,hi,p1.z,p0.x,lo,p0.z,p1.x,hi,p1.z,p0.x,hi,p0.z);mesh.uv.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);panels++;
    // Physical relief only where seen from a street. The atlas carries the remaining detail.
    if(shop){
     storefronts++;
     if(hiDetail&&r()<.62){const overhang=Math.min(.95,Math.max(.22,road.d-road.s.w/2-.6));add(awnings,along,overhang*.52,fh-.18,cw*.94,.16,overhang,hex(t.accent))}
     if(hiDetail)add(trim,along,.15,.105,cw*.92,.16,.28,hex(t.trim));
    }else if(hiDetail&&variant===4&&villa&&road.d>road.s.w/2+1.25){const dep=Math.min(.82,road.d-road.s.w/2-.7);add(awnings,along,dep*.49,fh*.87,cw*.95,.18,dep,hex(t.accent));add(trim,along,.13,.13,cw*.85,.23,.31,hex(t.trim))}
    if(hiDetail&&cw>1.9&&variant!==7&&variant!==4){
     add(trim,along,.11,f*fh+fh*.215,cw*(variant===2?.83:variant===1?.69:.51),.085,.25,hex(t.trim));
     if(bal&&fh>2.4&&road.d>road.s.w/2+1.5){
      const bw=cw*.86,depth=Math.min(1.0,Math.max(.35,road.d-road.s.w/2-1.05));
      add(balcony,along,depth*.50,f*fh+.16,bw,.21,depth,hex(t.trim));
      if(row===3||row===6){add(glassRail,along,depth*.94,f*fh+.67,bw*.94,.83,.045,0x4a7886)}
      else{add(rail,along,depth*.94,f*fh+1.02,bw,.065,.065,hex(t.frame));add(rail,along,depth*.94,f*fh+.34,bw,.055,.055,hex(t.frame));for(let n=0;n<5;n++)add(rail,along-bw*.44+n*bw*.22,depth*.94,f*fh+.68,.038,.64,.05,hex(t.frame))}
     }else if(f>0&&r()<.26){
      const off=cw*.32;add(ac,along+off,.21,f*fh+.72,.57,.42,.37,0xd1d1c7);add(vents,along+off,.405,f*fh+.72,.39,.26,.018,0x626d6e);
     }
    }
   }
   if(roofHasProps&&len>1.5){add(trim,len*.5,.02,height+.22,len,.48,.17,hex(t.trim));if(hiDetail)add(trim,len*.5,.07,height+.48,len,.10,.25,hex(t.trim))}
   if(hiDetail&&len>4&&!blocked&&r()<.55)add(pipes,len-.20,.10,height*.50,.065,height,.075,0x8d8374);
  }
  if(!meta.salimStyle&&roofHasProps&&pointInside(x,z,pts)&&!(meta.holes||[]).some(p=>pointInside(x,z,p))){
   const y=base+height-city.heightAt(x,z);
   if(r()<.52){const size=Math.min(1.55,w*.22,d*.22);tanks.push({x,z,y:y+.77,w:size,h:1.32,d:size,c:pick([0x6c7776,0x242c2c,0xd2d1be,0x5d6b73],r)});roofDetails++}
   if(r()<.27&&w>7&&d>7){roofboxes.push({x,z,y:y+.80,w:Math.min(3.2,w*.25),h:1.60,d:Math.min(3.1,d*.25),c:hex(t.wall)});roofDetails++}
  }
 }
 for(const batch of batches.values()){
  if(!batch.p.length)continue;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(batch.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));g.computeVertexNormals();g.computeBoundingSphere();
  // DoubleSided ensures polygon winding from both map providers renders correctly.
  const m=new T.Mesh(g,surface);m.name='Mapped architectural facade';m.receiveShadow=true;city.scene.add(m);
 }
 const concrete=new T.MeshStandardMaterial({color:0xffffff,roughness:.90}),metal=new T.MeshStandardMaterial({color:0xffffff,roughness:.55,metalness:.18});
 // Detail geometry is spatially batched, so an iPhone need not render every
 // balcony or roof tank across the whole district on every frame.
 const groups=new Map(),cell=105;
 function batch(arr,key,material,geometry){
  for(const p of arr){const tx=Math.floor(p.x/cell),tz=Math.floor(p.z/cell),k=tx+','+tz;if(!groups.has(k))groups.set(k,{x:(tx+.5)*cell,z:(tz+.5)*cell,sets:new Map(),meshes:[]});const group=groups.get(k);if(!group.sets.has(key))group.sets.set(key,{arr:[],material,geometry});group.sets.get(key).arr.push(p)}
 }
 batch([...trim,...balcony,...ac,...roofboxes],'stone',concrete,box);
 batch([...rail,...vents,...pipes],'metal',metal,box);
 batch(awnings,'awning',new T.MeshStandardMaterial({color:0xffffff,roughness:.70}),box);
 batch(glassRail,'glass',new T.MeshStandardMaterial({color:0xffffff,roughness:.32,metalness:.24}),box);
 batch(tanks,'tanks',concrete,new T.CylinderGeometry(.50,.50,1,12));
 const chunks=[...groups.values()];for(const g of chunks){for(const set of g.sets.values()){const m=instance(city.scene,set.geometry,set.material,set.arr);if(m){m.name='Nearby architectural details';m.visible=false;g.meshes.push(m)}}delete g.sets}
 city.architectureChunks=chunks;
 city.updateArchitecture=(camera,quality=1)=>{
  const radius=[135,190,245][quality]||190,position=camera.position;
  for(const g of chunks){const shown=Math.hypot(position.x-g.x,position.z-g.z)<radius+75;for(const m of g.meshes)m.visible=shown}
 };
 city.detailedBuildings=count;city.architectureStats={buildings:count,panels,storefronts,roofDetails,palettes:themesUsed.size,batches:batches.size,detailChunks:chunks.length};
}
