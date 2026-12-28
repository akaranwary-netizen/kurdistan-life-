import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';

const base=import.meta.env.BASE_URL;
const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const textureLoader=new T.TextureLoader();
async function tex(name,srgb=true){
 const t=await textureLoader.loadAsync(base+'textures/'+name);
 t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
 return t
}
export async function loadGraphics(renderer,scene){
 const model=name=>gltf.loadAsync(base+'models/'+name+'.glb').then(r=>r.scene);
 const list={playerSUV:model('player-suv'),suv:model('suv'),pickup:model('pickup'),executive:model('executive'),cypress:model('cypress'),treeLeaves:tex('tree-leaves.webp'),treeBark:tex('tree-bark.jpg'),treeImpostor:tex('tree-impostor.webp'),ground:tex('ground-gravel.jpg'),patchRoad:tex('street-asphalt.jpg'),patchNormal:tex('street-asphalt-normal.jpg',false),patchRough:tex('street-asphalt-rough.jpg',false),grass:tex('grass-ground.jpg'),brickPaving:tex('brick-pavers.jpg'),brickNormal:tex('brick-pavers-normal.jpg',false),car:gltf.loadAsync(base+'models/saloon.glb').then(r=>r.scene),traffic:gltf.loadAsync(base+'models/traffic.glb').then(r=>r.scene),asphalt:tex('asphalt.jpg'),asphaltNormal:tex('asphalt-normal.jpg',false),concrete:tex('concrete.jpg'),buildingBrick:tex('building-brick.jpg'),buildingPlaster:tex('building-plaster.jpg'),concreteNormal:tex('concrete-normal.jpg',false),paving:tex('paving.jpg'),reflection:new RGBELoader().loadAsync(base+'textures/street.hdr')};
 const pairs=await Promise.all(Object.entries(list).map(async ([key,promise])=>{try{return [key,await promise]}catch(e){console.warn('Optional graphics asset unavailable:',key,e);return [key,null]}}));
 const assets=Object.fromEntries(pairs);
 if(assets.reflection)try{const pmrem=new T.PMREMGenerator(renderer);pmrem.compileEquirectangularShader();const target=pmrem.fromEquirectangular(assets.reflection);scene.environment=target.texture;scene.environmentIntensity=.75;assets.reflection.dispose();pmrem.dispose()}catch(e){console.warn("Environment reflection unavailable",e)}
 return assets;
}
