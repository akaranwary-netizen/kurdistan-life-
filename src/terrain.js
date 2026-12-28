import * as T from 'three';

// Local high-resolution / distant low-resolution DEM mesh. The triangular
// sampler matches the rendered ground exactly, so roads and cars follow it.
export class Terrain{
 constructor(data,scene,assets={}){
  this.data=data;this.axis=data.axis;this.size=data.axis.length;this.heights=data.height;
  const positions=[],colors=[],uv=[],indices=[],n=this.size;
  const sand=new T.Color('#a99b7c'),city=new T.Color('#b1a88e'),hill=new T.Color('#6e785c'),rock=new T.Color('#999380'),green=new T.Color('#8c956e');
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=this.axis[i],z=this.axis[j],y=this.heights[j][i];positions.push(x,y,z);uv.push(x/4.8,z/4.8);
   const distance=Math.hypot(x,z);
   const variation=.5+.22*Math.sin(x*.034+z*.023)+.16*Math.sin(x*.073-z*.071);
   const c=city.clone().lerp(sand,variation*.45);
   const h=this.data.referenceElevation+y;
   if(distance>520)c.lerp(hill,Math.min(.92,(distance-520)/1600));
   c.lerp(green,Math.max(0,Math.min(.5,variation*.7))*Math.max(0,1-Math.abs(h-950)/420));
   const property=Math.hypot(x-52,z-3);if(property<230)c.lerp(new T.Color('#82945f'),.72*Math.min(1,(230-property)/48)*(.65+.35*variation));
   c.lerp(rock,Math.max(0,Math.min(.85,(h-1050)/550)));
   c.multiplyScalar(assets.ground?1.7+variation*.2:.93+variation*.12);colors.push(c.r,c.g,c.b);
  }
  for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;indices.push(a,c,b,b,c,d)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#dedbd0';ctx.fillRect(0,0,128,128);
  let seed=81234;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  for(let i=0;i<4200;i++){const v=Math.floor(150+rnd()*84);ctx.fillStyle='rgba('+v+','+v+','+Math.max(0,v-10)+',.35)';ctx.fillRect(rnd()*128,rnd()*128,1+rnd()*2,1+rnd()*2)}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,map:assets.ground||tex,roughness:1}));m.name='Real elevation terrain';m.receiveShadow=true;
  if(data.salimCut?.length>1){
   const num=v=>Number(v).toFixed(3);
   const cuts=data.salimCut.slice(1).map((b,i)=>{const a=data.salimCut[i];return `if (vSalimXZ.x >= ${num(a[0])} && vSalimXZ.x <= ${num(b[0])}) {float t=(vSalimXZ.x-(${num(a[0])}))/((${num(b[0])})-(${num(a[0])}));float mid=mix(${num(a[1])},${num(b[1])},t);float hw=mix(${num(a[2])},${num(b[2])},t);if(abs(vSalimXZ.y-mid)<hw) discard;}`}).join('\n');
   m.material.onBeforeCompile=shader=>{shader.vertexShader='varying vec2 vSalimXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSalimXZ=position.xz;');shader.fragmentShader='varying vec2 vSalimXZ;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+cuts)};
   m.material.customProgramCacheKey=()=> 'salim-terrain-cut-v1';
  }
  scene.add(m);
 }
 index(v){let a=0,b=this.size-1;while(b-a>1){const m=(a+b)>>1;if(this.axis[m]<=v)a=m;else b=m}return a}
 height(x,z){
  const i=this.index(x),j=this.index(z),ax=this.axis,yy=this.heights;
  const u=T.MathUtils.clamp((x-ax[i])/(ax[i+1]-ax[i]),0,1),v=T.MathUtils.clamp((z-ax[j])/(ax[j+1]-ax[j]),0,1);
  if(u+v<=1)return yy[j][i]*(1-u-v)+yy[j][i+1]*u+yy[j+1][i]*v;
  return yy[j+1][i+1]*(u+v-1)+yy[j][i+1]*(1-v)+yy[j+1][i]*(1-u);
 }
}
