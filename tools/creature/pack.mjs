// node tools/creature/pack.mjs <build.py's out folder> [colour quality] [normal quality] [surface quality] [colour's size]
// Thins the mesh for distance, compresses geometry (meshopt) and pictures (Basis, KTX2) and writes public/assets/game/creature.glb,
// or with CREATURE=flyer, as for build.py, flyer.glb.
// The encoders are not the repository's: they stand in CREATURE_ENV/ktx (npm i meshoptimizer ktx2-encoder@0.5.1, in ktx/old; later versions refuse 4096 x 4096).
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';

const NAME=process.env.CREATURE || 'creature',[dir,cq='190',nq='225',sq='150',cs='3072']=process.argv.slice(2),ENV=process.env.CREATURE_ENV ?? fileURLToPath(new URL('.venv',import.meta.url));
const use=name=>import(pathToFileURL(`${ENV}/ktx/old/node_modules/${name}`).href);
const {MeshoptEncoder,MeshoptSimplifier}=await use('meshoptimizer/index.js'),{encodeToKTX2}=await use('ktx2-encoder/dist/node/index.js');
await MeshoptEncoder.ready;await MeshoptSimplifier.ready;

const info=JSON.parse(await readFile(dir+'/mesh.json','utf8')),raw=await readFile(dir+'/mesh.bin');
const n=info.vertices,m=info.triangles;
let o=0;
const take=(T,count)=>{const a=new T(raw.buffer.slice(raw.byteOffset+o,raw.byteOffset+o+count*T.BYTES_PER_ELEMENT));o+=count*T.BYTES_PER_ELEMENT;return a;};
const P=take(Float32Array,n*3),N=take(Float32Array,n*3),UV=take(Float32Array,n*2),I=take(Uint32Array,m*3),J=take(Uint8Array,n*4),W=take(Uint8Array,n*4),K=take(Uint8Array,n);

const chunks=[],gltf={asset:{version:'2.0',generator:'rebelsmith tools/creature',copyright:'Made for this game by tools/creature'},
  extensionsUsed:['EXT_meshopt_compression','KHR_texture_basisu','KHR_mesh_quantization'],extensionsRequired:['EXT_meshopt_compression','KHR_texture_basisu','KHR_mesh_quantization'],
  scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],skins:[],materials:[],textures:[],images:[],samplers:[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}],accessors:[],bufferViews:[]};
let size=0,loose=0;
function put(bytes) {
  const b=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength),pad=(4-b.length%4)%4,at=size;
  chunks.push(b,Buffer.alloc(pad));
  size+=b.length+pad;
  return at;
}
function packed(source,count,stride,mode,filter) {
  const bytes=MeshoptEncoder.encodeGltfBuffer(source,count,stride,mode,0),at=put(bytes),length=count*stride;
  gltf.bufferViews.push({buffer:1,byteOffset:loose,byteLength:length,...(mode==='ATTRIBUTES'?{byteStride:stride,target:34962}:{target:34963}),
    extensions:{EXT_meshopt_compression:{buffer:0,byteOffset:at,byteLength:bytes.length,byteStride:stride,count,mode,...(filter?{filter}:{})}}});
  loose+=length+(4-length%4)%4;
  return gltf.bufferViews.length-1;
}
const bytesOf=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const accessor=a=>gltf.accessors.push(a)-1;
function attributes(order) {
  const c=order.length,pos=new Float32Array(c*3),nor=new Float32Array(c*4),uv=new Uint16Array(c*2),j=new Uint8Array(c*4),w=new Uint8Array(c*4);
  const min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];
  order.forEach((v,i)=>{
    for (let k=0;k<3;k++) {pos[i*3+k]=P[v*3+k];nor[i*4+k]=N[v*3+k];min[k]=Math.min(min[k],P[v*3+k]);max[k]=Math.max(max[k],P[v*3+k]);}
    for (let k=0;k<2;k++) uv[i*2+k]=Math.round(Math.min(1,Math.max(0,UV[v*2+k]))*65535);
    for (let k=0;k<4;k++) {j[i*4+k]=J[v*4+k];w[i*4+k]=W[v*4+k];}
  });
  return {
    POSITION:accessor({bufferView:packed(MeshoptEncoder.encodeFilterExp(pos,c,12,15),c,12,'ATTRIBUTES','EXPONENTIAL'),componentType:5126,count:c,type:'VEC3',min:min.map(q=>q-.01),max:max.map(q=>q+.01)}),
    NORMAL:accessor({bufferView:packed(MeshoptEncoder.encodeFilterOct(nor,c,4,8),c,4,'ATTRIBUTES','OCTAHEDRAL'),componentType:5120,count:c,type:'VEC3',normalized:true}),
    TEXCOORD_0:accessor({bufferView:packed(bytesOf(uv),c,4,'ATTRIBUTES'),componentType:5123,count:c,type:'VEC2',normalized:true}),
    JOINTS_0:accessor({bufferView:packed(j,c,4,'ATTRIBUTES'),componentType:5121,count:c,type:'VEC4'}),
    WEIGHTS_0:accessor({bufferView:packed(w,c,4,'ATTRIBUTES'),componentType:5121,count:c,type:'VEC4',normalized:true}),
  };
}
const indices=a=>accessor({bufferView:packed(bytesOf(Uint32Array.from(a)),a.length,4,'TRIANGLES'),componentType:5125,count:a.length,type:'SCALAR'});

// One set of vertices; a level of detail is another list of triangles over them. What breaks off is a mesh of its own,
// and so is skin that light comes through (kind 10).
const body=[],rock=[],thin=[];
for (let t=0;t<m;t++) (K[I[t*3]]===9?rock:K[I[t*3]]===10?thin:body).push(I[t*3],I[t*3+1],I[t*3+2]);
const feel=new Float32Array(n*5);
for (let i=0;i<n;i++) feel.set([N[i*3],N[i*3+1],N[i*3+2],UV[i*2]*4,UV[i*2+1]*4],i*5);
const full=Uint32Array.from(body),levels=[full];
for (const [share,error] of [[.38,.004],[.12,.012]]) {
  const [l,e]=MeshoptSimplifier.simplifyWithAttributes(full,P,3,feel,5,[.6,.6,.6,.3,.3],null,Math.floor(full.length*share/3)*3,error,['Permissive']);
  console.log('level',l.length/3,'triangles, off by',(e*70).toFixed(3),'m');
  levels.push(l);
}
function compact(lists) {
  const [remap,count]=MeshoptEncoder.reorderMesh(Uint32Array.from(lists[0]),true,false),order=new Uint32Array(count);
  remap.forEach((to,v)=>{if (to!==0xffffffff) order[to]=v;});
  return {order,lists:lists.map(l=>Uint32Array.from(l,v=>remap[v]))};
}
const main=compact(levels),shared=attributes(main.order);
// The format gives each four by four texels one hue and four steps of brightness. That is plenty for one value and ruin for two, so a
// picture holds grey and alpha, each in a slice of its own: the normal's x and y, shade and roughness, and the heat beside the colour.
const picture=async (name,qualityLevel,options={},size=0)=>{
  const decode=async()=>{
    const out=dir+'/'+name+'.raw';
    execFileSync(ENV+'/v/Scripts/python.exe',['-c','import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert("RGBA");s=min(i.width,int(sys.argv[3]) or i.width);i=i if s==i.width else Image.merge("RGBA",[b.resize((s,s),Image.LANCZOS) for b in i.split()]);open(sys.argv[2],"wb").write(i.width.to_bytes(4,"little")+i.tobytes())',`${dir}/${name}.png`,out,String(size)]);
    const b=await readFile(out),width=b.readUInt32LE(0);
    return {data:new Uint8Array(b.buffer,b.byteOffset+4,b.length-4),width,height:(b.length-4)/4/width};
  };
  const bytes=await encodeToKTX2(new Uint8Array(4),{generateMipmap:true,isUASTC:false,compressionLevel:2,imageDecoder:decode,isYFlip:false,isPerceptual:false,isSetKTX2SRGBTransferFunc:false,qualityLevel,...options});
  console.log(name,(bytes.length/1e6).toFixed(2),'MB');
  gltf.bufferViews.push({buffer:0,byteOffset:put(bytes),byteLength:bytes.length});
  gltf.images.push({name,mimeType:'image/ktx2',bufferView:gltf.bufferViews.length-1});
  return gltf.textures.push({sampler:0,extensions:{KHR_texture_basisu:{source:gltf.images.length-1}}})-1;
};
const colour=await picture('colour',+cq,{isPerceptual:true,isSetKTX2SRGBTransferFunc:true},+cs);
const normal=await picture('normal',+nq);
const surface=await picture('surface',+sq);
// material.js knows which channel means what: a plain glTF reader would not
gltf.materials.push({name:'creature',extras:{metres:+info.metres.toFixed(2)},pbrMetallicRoughness:{baseColorTexture:{index:colour},metallicRoughnessTexture:{index:surface},metallicFactor:0,roughnessFactor:1},occlusionTexture:{index:surface},normalTexture:{index:normal}});

const at=Object.fromEntries(info.bones.map(b=>[b.name,b.at])),index=Object.fromEntries(info.bones.map((b,i)=>[b.name,i]));
for (const b of info.bones) gltf.nodes.push({name:b.name,translation:b.at.map((v,k)=>v-(b.parent?at[b.parent][k]:0))});
for (const b of info.bones) if (b.parent) (gltf.nodes[index[b.parent]].children ??=[]).push(index[b.name]);
const inverse=new Float32Array(info.bones.length*16);
info.bones.forEach((b,i)=>inverse.set([1,0,0,0,0,1,0,0,0,0,1,0,-b.at[0],-b.at[1],-b.at[2],1],i*16));
gltf.bufferViews.push({buffer:0,byteOffset:put(inverse),byteLength:inverse.byteLength});
gltf.skins.push({joints:info.bones.map((_,i)=>i),skeleton:0,inverseBindMatrices:accessor({bufferView:gltf.bufferViews.length-1,componentType:5126,count:info.bones.length,type:'MAT4'})});
gltf.scenes[0].nodes.push(0);
const mesh=(name,attributes,list,skin)=>{
  gltf.meshes.push({name,primitives:[{attributes,indices:indices(list),material:0}]});
  gltf.scenes[0].nodes.push(gltf.nodes.push({name,mesh:gltf.meshes.length-1,...(skin?{skin:0}:{})})-1);
};
main.lists.forEach((l,k)=>mesh('level'+k,shared,l,true));
if (thin.length) {const s=compact([thin]);mesh('skin',attributes(s.order),s.lists[0],true);}
const lump=compact([rock]),{POSITION,NORMAL,TEXCOORD_0}=attributes(lump.order);
mesh('rock',{POSITION,NORMAL,TEXCOORD_0},lump.lists[0],false);

const bin=Buffer.concat(chunks);
gltf.buffers=[{byteLength:bin.length},{byteLength:loose,extensions:{EXT_meshopt_compression:{fallback:true}}}];
let json=Buffer.from(JSON.stringify(gltf));
json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,0x20)]);
const word=(...v)=>{const b=Buffer.alloc(v.length*4);v.forEach((x,i)=>b.writeUInt32LE(x,i*4));return b;};
const file=Buffer.concat([word(0x46546C67,2,28+json.length+bin.length,json.length,0x4E4F534A),json,word(bin.length,0x004E4942),bin]);
await writeFile(new URL('../../public/assets/game/'+NAME+'.glb',import.meta.url),file);
console.log(NAME+'.glb',(file.length/1e6).toFixed(2),'MB,',main.order.length,'vertices,',full.length/3,'triangles');
process.exit(0);
