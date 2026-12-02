// node bench/game-assets/pack-people.mjs <build-people out dir>
// Adds LODs (meshoptimizer) and writes public/assets/game/people.glb: one skinned mesh per
// person and LOD ("man1_0", "man1_1", ...), one skeleton per person ("man1:hips", ...).
import {readFile,writeFile} from 'node:fs/promises';
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js';

const dir=process.argv[2];
const PEOPLE={player:[28260],man1:[5200,2200,760],man2:[5600,2200,760],man3:[5200,2200,760],woman1:[5600,2200,760],woman2:[5800,2200,760]};
await MeshoptSimplifier.ready;

const chunks=[],gltf={asset:{version:'2.0',generator:'rebelsmith pack-people'},extensionsUsed:['EXT_texture_webp'],extensionsRequired:['EXT_texture_webp'],
  scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],skins:[],materials:[],textures:[],images:[],samplers:[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}],
  accessors:[],bufferViews:[]};
let offset=0;
function view(bytes,target) {
  const b=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength),pad=(4-b.length%4)%4;
  chunks.push(b,Buffer.alloc(pad));
  gltf.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,...(target?{target}:{})});
  offset+=b.length+pad;
  return gltf.bufferViews.length-1;
}
function accessor(array,type,componentType,{target=34962,normalized=false,minmax=false}={}) {
  const size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[type],a={bufferView:view(array,target),componentType,count:array.length/size,type};
  if (normalized) a.normalized=true;
  if (minmax) {
    a.min=Array(size).fill(Infinity);a.max=Array(size).fill(-Infinity);
    for (let i=0;i<array.length;i++) {a.min[i%size]=Math.min(a.min[i%size],array[i]);a.max[i%size]=Math.max(a.max[i%size],array[i]);}
  }
  gltf.accessors.push(a);
  return gltf.accessors.length-1;
}

for (const [name,targets] of Object.entries(PEOPLE)) {
  const info=JSON.parse(await readFile(`${dir}/${name}.json`,'utf8')),raw=await readFile(`${dir}/${name}.bin`);
  const n=info.vertices,m=info.triangles;
  let o=0;
  const take=(T,count)=>{const a=new T(raw.buffer.slice(raw.byteOffset+o,raw.byteOffset+o+count*4));o+=count*4;return a;};
  const P=take(Float32Array,n*3),N=take(Float32Array,n*3),UV=take(Float32Array,n*2),J=take(Uint32Array,n*4),W=take(Float32Array,n*4),T=take(Float32Array,n*2),I=take(Uint32Array,m*3);
  const image=view(await readFile(`${dir}/${name}.webp`));
  gltf.images.push({bufferView:image,mimeType:'image/webp',name});
  gltf.textures.push({sampler:0,extensions:{EXT_texture_webp:{source:gltf.images.length-1}}});
  gltf.materials.push({name,doubleSided:true,alphaMode:'MASK',alphaCutoff:.45,pbrMetallicRoughness:{baseColorTexture:{index:gltf.textures.length-1},metallicFactor:0,roughnessFactor:.82}});
  const material=gltf.materials.length-1;
  const base=gltf.nodes.length,at=Object.fromEntries(info.bones.map(b=>[b.name,b.at]));
  info.bones.forEach(b=>{
    const p=b.parent?at[b.parent]:[0,0,0];
    gltf.nodes.push({name:`${name}:${b.name}`,translation:b.at.map((v,k)=>v-p[k]),children:[]});
  });
  info.bones.forEach((b,i)=>{if (b.parent) gltf.nodes[base+info.bones.findIndex(c=>c.name===b.parent)].children.push(base+i);});
  info.bones.forEach((b,i)=>{if (!gltf.nodes[base+i].children.length) delete gltf.nodes[base+i].children;});
  const inverse=new Float32Array(info.bones.length*16);
  info.bones.forEach((b,i)=>{inverse.set([1,0,0,0,0,1,0,0,0,0,1,0,-b.at[0],-b.at[1],-b.at[2],1],i*16);});
  gltf.skins.push({joints:info.bones.map((_,i)=>base+i),skeleton:base,inverseBindMatrices:accessor(inverse,'MAT4',5126,{target:undefined})});
  const children=[base];
  const attributes=new Float32Array(n*5);
  for (let i=0;i<n;i++) attributes.set([N[i*3],N[i*3+1],N[i*3+2],UV[i*2],UV[i*2+1]],i*5);
  targets.forEach((target,lod)=>{
    let index=I;
    if (target*1.02<m) {
      [index]=MeshoptSimplifier.simplifyWithAttributes(I,P,3,attributes,5,lod===2?[.05,.05,.05,.15,.15]:[.2,.2,.2,.5,.5],null,target*3,lod===2?.25:.1,lod?['Permissive']:[]);
      if (index.length>target*3*1.25) console.log('  over target',name,lod,index.length/3);
    }
    const remap=new Map(),order=[];
    const out=Uint32Array.from(index,v=>{if (!remap.has(v)) {remap.set(v,order.length);order.push(v);}return remap.get(v);});
    const pick=(A,size,Out,f=v=>v)=>{const a=new Out(order.length*size);order.forEach((v,i)=>{for (let k=0;k<size;k++) a[i*size+k]=f(A[v*size+k]);});return a;};
    const weights=new Uint8Array(order.length*4);
    order.forEach((v,i)=>{
      let left=255;
      for (let k=1;k<4;k++) {const w=Math.round(W[v*4+k]*255);weights[i*4+k]=w;left-=w;}
      weights[i*4]=left;
    });
    const color=new Uint8Array(order.length*4);
    order.forEach((v,i)=>color.set([Math.round(T[v*2]*255),Math.round(T[v*2+1]*51),0,255],i*4));
    const normal=new Int8Array(order.length*4);
    order.forEach((v,i)=>{for (let k=0;k<3;k++) normal[i*4+k]=Math.round(N[v*3+k]*127);});
    const normalView={bufferView:view(normal,34962),componentType:5120,count:order.length,type:'VEC3',normalized:true};
    gltf.bufferViews[normalView.bufferView].byteStride=4;
    gltf.accessors.push(normalView);
    const prim={attributes:{POSITION:accessor(pick(P,3,Float32Array),'VEC3',5126,{minmax:true}),NORMAL:gltf.accessors.length-2,
      TEXCOORD_0:accessor(pick(UV,2,Uint16Array,v=>Math.round(Math.max(0,Math.min(1,v))*65535)),'VEC2',5123,{normalized:true}),
      JOINTS_0:accessor(pick(J,4,Uint8Array),'VEC4',5121),WEIGHTS_0:accessor(weights,'VEC4',5121,{normalized:true}),
      _DYE:accessor(color,'VEC4',5121,{normalized:true})},
      indices:accessor(order.length>65535?out:Uint16Array.from(out),'SCALAR',order.length>65535?5125:5123,{target:34963}),material};
    prim.attributes.NORMAL=gltf.accessors.indexOf(normalView);
    gltf.meshes.push({name:`${name}_${lod}`,primitives:[prim]});
    gltf.nodes.push({name:`${name}_${lod}`,mesh:gltf.meshes.length-1,skin:gltf.skins.length-1});
    children.push(gltf.nodes.length-1);
    console.log(name,lod,out.length/3,'tris',order.length,'verts');
  });
  gltf.nodes.push({name,children});
  gltf.scenes[0].nodes.push(gltf.nodes.length-1);
}
const bin=Buffer.concat(chunks);
gltf.buffers=[{byteLength:bin.length}];
let json=Buffer.from(JSON.stringify(gltf));
json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,0x20)]);
const header=Buffer.alloc(12);header.writeUInt32LE(0x46546C67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);
const ch=(len,type)=>{const b=Buffer.alloc(8);b.writeUInt32LE(len,0);b.write(type,4,'binary');return b;};
await writeFile('public/assets/game/people.glb',Buffer.concat([header,ch(json.length,'JSON'),json,ch(bin.length,'BIN\0'),bin]));
console.log('people.glb',28+json.length+bin.length);
