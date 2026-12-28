import * as T from 'three';
const facadeMat=(color,roughness=.9,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
export function isDetailedFootprint(city,pts,height,id){
 if(!city.data.landmark||height<3.9||height>24||id?.startsWith('156013928')||id?.startsWith('156013929'))return false;
 const x=pts.reduce((n,p)=>n+p[0],0)/pts.length,z=pts.reduce((n,p)=>n+p[1],0)/pts.length;
 return Math.hypot(x-city.data.landmark.x,z-city.data.landmark.z)<370;
}
export function detailMappedBuildings(city,{instance}){
 const trim=[],glass=[],shadow=[],balconies=[],rails=[],doors=[],aircon=[],signs=[];
 let count=0;
 const box=new T.BoxGeometry(1,1,1),windowColors=[0x50656d,0x647477,0x374b4f,0x667578,0x3f5459];
 for(const [height,pts,id] of city.data.buildings){
  if(!isDetailedFootprint(city,pts,height,id))continue;
  const x=pts.reduce((n,p)=>n+p[0],0)/pts.length,z=pts.reduce((n,p)=>n+p[1],0)/pts.length;
  const base=city.heightAt(x,z),floors=Math.max(1,Math.round(height/3.12)),fh=height/floors;
  const area=pts.reduce((n,p,i)=>{const q=pts[(i+1)%pts.length];return n+p[0]*q[1]-q[0]*p[1]},0),side=area>0?1:-1;
  count++;
  for(let j=0;j<pts.length;j++){
   const a=pts[j],b=pts[(j+1)%pts.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<4||len>80)continue;
   const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,nx=side*dz,nz=-side*dx,rot=Math.atan2(-dz,dx);
   const point=(along,off)=>({x:a[0]+dx*along+nx*off,z:a[1]+dz*along+nz*off});
   const add=(arr,along,offset,y,w,h,d,c)=>{const p=point(along,offset);arr.push({...p,y:base+y-city.heightAt(p.x,p.z),w,h,d,c,rot})};
   // A stone facade with real coping, close-set windows and sill shadows.
   add(trim,len/2,.09,height-.05,len,.17,.30,0xd8cdbb);
   add(trim,len/2,.09,.36,len,.27,.26,0xb7b0a2);
   const middle=point(len/2,1.1),road=city.nearest(middle.x,middle.z,30),front=road&&road.d<24&&Math.hypot(road.x-middle.x,road.z-middle.z)<Math.hypot(road.x-x,road.z-z);
   const cols=Math.max(1,Math.floor(len/3.0)),cw=len/cols;
   for(let f=0;f<floors;f++){
    if(f>0)add(trim,len/2,.075,f*fh-.12,len,.14,.24,0xdad0bf);
    for(let k=0;k<cols;k++){
     const along=(k+.5)*cw,shop=front&&road.s.big&&f===0&&cols>1;
     const ww=Math.min(cw*.66,shop?2.35:1.62),wh=shop?fh*.72:fh*.52,wy=f*fh+(shop?fh*.43:fh*.57);
     add(shadow,along,.028,wy,ww+.17,wh+.17,.065,0x4e4b45);add(trim,along,.063,wy,ww+.10,wh+.10,.12,0xc5c0b4);
     add(glass,along,.13,wy,ww-.09,wh-.09,.045,windowColors[(j+k+f)%windowColors.length]);
     add(trim,along,.163,wy,.035,wh,.05,0xa9aba4);
     if(!shop)add(trim,along,.18,wy-wh/2-.06,ww+.24,.10,.33,0xe3d5bd);
     if(front&&f>0&&(j+k)%4===1&&height>6){
      add(balconies,along,.49,f*fh+.06,ww+.57,.19,.98,0xd4c9b8);
      add(rails,along,.96,f*fh+.57,ww+.55,.065,.065,0x4a524f);
      for(const sign of [-1,1])add(rails,along+sign*(ww+.4)/2,.96,f*fh+.32,.06,.54,.06,0x505854);
      for(let n=1;n<5;n++)add(rails,along-(ww+.44)/2+n*(ww+.44)/5,.96,f*fh+.32,.032,.54,.05,0x505854);
     }else if(f>0&&(j*3+k*5+f)%7===0)add(aircon,along+ww*.55,.25,wy-wh*.35,.48,.38,.35,0xc4c2b4);
     if(shop&&(k%2===0))add(signs,along,.24,fh*.88,ww+.3,.35,.18,[0x485e4e,0x7a5b42,0x46575d][(j+k)%3]);
    }
   }
   if(front&&!road.s.big)add(doors,len*.5,.1,1.1,1.04,2.15,.10,0x686359);
  }
 }
 const stone=facadeMat(0xffffff,.92),reflective=facadeMat(0xffffff,.30,.25);reflective.envMapIntensity=1.25;
 for(const data of [trim,balconies,aircon])instance(city.scene,box,stone,data);
 instance(city.scene,box,reflective,glass);
 for(const data of [shadow,rails,doors,signs])instance(city.scene,box,facadeMat(0xffffff,.72),data);
 city.detailedBuildings=count;
}
