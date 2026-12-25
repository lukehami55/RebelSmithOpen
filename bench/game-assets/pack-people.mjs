// node bench/game-assets/pack-people.mjs <build-people out dir>      (needs `npm i --no-save meshoptimizer` for the encoder)
// Detail levels, compression and pictures: writes public/assets/game/people-2.glb. One skinned mesh per person and level ("man1_0",
// "man1_1", ...), one skeleton per person ("man1:hips", ...). Each person's node carries what the wardrobe needs to know: crown and eye
// height, and the groups of triangles that can be worn or left off, [name, kind, what covers it, what skin it covers].
import {readFile,writeFile} from 'node:fs/promises';
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';

const dir=process.argv[2],PEOPLE=['man1','man2','man3','man4','man5','man6','woman1','woman2','woman3','woman4','woman5','woman6','boy1','girl1'];
// Triangles near, middle, far. Garments bring their own (wardrobe.py).
const SKIN={skin:[5600,1250,330],arm:[560,170,60],leg:[640,190,70]},EYES=[172,64,0],PLAYER=[33000];
await MeshoptSimplifier.ready;await MeshoptEncoder.ready;

const chunks=[],gltf={asset:{version:'2.0',generator:'rebelsmith pack-people'},extensionsUsed:['EXT_texture_webp','EXT_meshopt_compression'],extensionsRequired:['EXT_texture_webp','EXT_meshopt_compression'],
  scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],skins:[],materials:[],textures:[],images:[],samplers:[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}],
  accessors:[],bufferViews:[]};
let offset=0,plain=0;
function put(bytes) {
  const b=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength),pad=(4-b.length%4)%4,at=offset;
  chunks.push(b,Buffer.alloc(pad));offset+=b.length+pad;
  return {byteOffset:at,byteLength:b.length};
}
const view=bytes=>gltf.bufferViews.push({buffer:0,...put(bytes)})-1;
/** Vertex data (or an index), compressed. filter: how the bytes were prepared. */
function packed(array,count,stride,{mode='ATTRIBUTES',filter}={}) {
  const src=new Uint8Array(array.buffer,array.byteOffset,array.byteLength),out=MeshoptEncoder.encodeGltfBuffer(src,count,stride,mode);
  const v={buffer:1,byteOffset:plain,byteLength:src.length,...(mode==='ATTRIBUTES'?{byteStride:stride,target:34962}:{target:34963}),
    extensions:{EXT_meshopt_compression:{buffer:0,...put(out),byteStride:stride,count,mode,...(filter?{filter}:{})}}};
  plain+=src.length+(4-src.length%4)%4;
  return gltf.bufferViews.push(v)-1;
}
const accessor=(bufferView,componentType,count,type,more={})=>gltf.accessors.push({bufferView,componentType,count,type,...more})-1;
const image=async file=>{gltf.images.push({bufferView:view(await readFile(file)),mimeType:'image/webp'});return gltf.textures.push({sampler:0,extensions:{EXT_texture_webp:{source:gltf.images.length-1}}})-1;};
const clothes=await image(`${dir}/wardrobe.webp`),folds=await image(`${dir}/wardrobe-normal.webp`);

for (const name of ['player',...PEOPLE]) {
  const solo=name==='player',info=JSON.parse(await readFile(`${dir}/${name}.json`,'utf8')),raw=await readFile(`${dir}/${name}.bin`),n=info.vertices,m=info.triangles;
  let o=0;
  const take=(T,count)=>{const a=new T(raw.buffer.slice(raw.byteOffset+o,raw.byteOffset+o+count*4));o+=count*4;return a;};
  // T: what it is made of, whose colour dyes it, what covers it (bits), how open to the sky.
  const P=take(Float32Array,n*3),N=take(Float32Array,n*3),UV=take(Float32Array,n*2),J=take(Uint32Array,n*4),W=take(Float32Array,n*4),T=take(Float32Array,n*4),I=take(Uint32Array,m*3);
  // The skin on the base colour; the shared wardrobe rides along as the emissive and normal pictures (the game's own shader mixes them).
  const material=gltf.materials.push({name,doubleSided:true,alphaMode:'MASK',alphaCutoff:.45,pbrMetallicRoughness:{baseColorTexture:{index:await image(`${dir}/${name}.webp`)},metallicFactor:0,roughnessFactor:.82},
    ...(solo?{}:{emissiveTexture:{index:clothes},normalTexture:{index:folds}})})-1;
  const base=gltf.nodes.length,at=Object.fromEntries(info.bones.map(b=>[b.name,b.at]));
  info.bones.forEach(b=>{const p=b.parent?at[b.parent]:[0,0,0];gltf.nodes.push({name:`${name}:${b.name}`,translation:b.at.map((v,k)=>v-p[k]),children:[]});});
  info.bones.forEach((b,i)=>{if (b.parent) gltf.nodes[base+info.bones.findIndex(c=>c.name===b.parent)].children.push(base+i);});
  info.bones.forEach((b,i)=>{if (!gltf.nodes[base+i].children.length) delete gltf.nodes[base+i].children;});
  const inverse=new Float32Array(info.bones.length*16);
  info.bones.forEach((b,i)=>{inverse.set([1,0,0,0,0,1,0,0,0,0,1,0,-b.at[0],-b.at[1],-b.at[2],1],i*16);});
  gltf.skins.push({joints:info.bones.map((_,i)=>base+i),skeleton:base,inverseBindMatrices:accessor(view(inverse),5126,info.bones.length,'MAT4')});
  const children=[base],attributes=new Float32Array(n*5),groups=[],groupOf=new Map();
  for (let i=0;i<n;i++) attributes.set([N[i*3],N[i*3+1],N[i*3+2],UV[i*2],UV[i*2+1]],i*5);
  const group=(run,cover)=>{const key=run.name+cover;if (!groupOf.has(key)) {groupOf.set(key,groups.length);groups.push([run.name,run.kind,cover,run.hides]);}return groupOf.get(key);};
  (solo?PLAYER:[0,1,2]).forEach((_,lod)=>{
    const remap=new Map(),order=[],out=[];
    let worn=0;
    for (const run of solo?[{name:'player',kind:'skin',first:0,count:m,vertex:0,vertices:n,hides:''}]:info.runs) {
      const want=solo?PLAYER[0]:run.kind==='skin'?run.part===4?EYES[lod]:SKIN[run.name][lod]:run.tris[lod];
      if (!want) continue;
      // Each garment on its own, so none borrows another's triangles. Simplify wants indices from 0.
      let index=I.slice(run.first*3,(run.first+run.count)*3).map(v=>v-run.vertex);
      if (want*1.02<run.count) {
        const p=P.subarray(run.vertex*3,(run.vertex+run.vertices)*3),a=attributes.subarray(run.vertex*5,(run.vertex+run.vertices)*5),hair=run.kind==='hair';
        const w=lod===2?[.05,.05,.05,.1,.1]:lod?[.12,.12,.12,.3,.3]:[.2,.2,.2,.5,.5];
        [index]=MeshoptSimplifier.simplifyWithAttributes(index,p,3,a,5,w,null,want*3,lod===2?.4:lod?.2:.08,lod || hair?['Permissive']:[]);
        if (index.length>want*3*1.25) [index]=MeshoptSimplifier.simplifyWithAttributes(index,p,3,a,5,w.map(v=>v*.3),null,want*3,.4,['Permissive']);
        if (index.length>want*3*1.35) console.log('  over target',name,lod,run.name,index.length/3,'of',want);
      }
      worn+=index.length/3;
      for (let t=0;t<index.length;t+=3) {
        const v=[0,1,2].map(k=>index[t+k]+run.vertex),g=solo?0:group(run,T[v[0]*4+2]&T[v[1]*4+2]&T[v[2]*4+2]);
        for (const q of v) {const key=q*64+g;if (!remap.has(key)) {remap.set(key,order.length);order.push([q,g]);}out.push(remap.get(key));}
      }
    }
    // Reorder for the vertex cache, then for compression.
    const idx=new Uint32Array(out),[re,used]=MeshoptEncoder.reorderMesh(idx,true,true),list=new Array(used);
    order.forEach((q,i)=>{if (re[i]!==0xffffffff) list[re[i]]=q;});
    const c=list.length,pos=new Float32Array(c*3),nor=new Float32Array(c*4),uv=new Uint16Array(c*2),joints=new Uint8Array(c*4),weights=new Uint8Array(c*4),dye=new Uint8Array(c*4),min=[9,9,9],max=[-9,-9,-9];
    list.forEach(([v,g],i)=>{
      for (let k=0;k<3;k++) {pos[i*3+k]=P[v*3+k];nor[i*4+k]=N[v*3+k];}
      for (let k=0;k<2;k++) uv[i*2+k]=Math.round(Math.max(0,Math.min(1,UV[v*2+k]))*65535);
      let left=255;
      for (let k=1;k<4;k++) {const w=Math.round(W[v*4+k]*255);weights[i*4+k]=w;left-=w;}
      weights[i*4]=left;
      for (let k=0;k<4;k++) joints[i*4+k]=weights[i*4+k]?J[v*4+k]:0;
      // The player: dye strength and part, as the field kit reads them. The street: colour slot, part, group, openness.
      dye.set(solo?[0,T[v*4]*51,0,255]:[T[v*4+1],T[v*4]*51,g,Math.round(T[v*4+3]*255)],i*4);
    });
    const pe=MeshoptEncoder.encodeFilterExp(pos,c,12,15),back=new Float32Array(c*3),ne=MeshoptEncoder.encodeFilterOct(nor,c,4,8);
    {const q=new Int32Array(pe.buffer,pe.byteOffset,c*3);for (let i=0;i<q.length;i++) {const e=q[i]>>24,f=q[i]<<8>>8;back[i]=f*2**e;min[i%3]=Math.min(min[i%3],back[i]);max[i%3]=Math.max(max[i%3],back[i]);}}
    const small=c<65536,ids=small?Uint16Array.from(idx):idx;
    const prim={attributes:{POSITION:accessor(packed(pe,c,12,{filter:'EXPONENTIAL'}),5126,c,'VEC3',{min,max}),NORMAL:accessor(packed(ne,c,4,{filter:'OCTAHEDRAL'}),5120,c,'VEC3',{normalized:true}),
      TEXCOORD_0:accessor(packed(uv,c,4),5123,c,'VEC2',{normalized:true}),JOINTS_0:accessor(packed(joints,c,4),5121,c,'VEC4'),WEIGHTS_0:accessor(packed(weights,c,4),5121,c,'VEC4',{normalized:true}),
      _DYE:accessor(packed(dye,c,4),5121,c,'VEC4',{normalized:true})},indices:accessor(packed(ids,idx.length,small?2:4,{mode:'TRIANGLES'}),small?5123:5125,idx.length,'SCALAR'),material};
    gltf.meshes.push({name:`${name}_${lod}`,primitives:[prim]});
    children.push(gltf.nodes.push({name:`${name}_${lod}`,mesh:gltf.meshes.length-1,skin:gltf.skins.length-1})-1);
    console.log(name,lod,worn,'tris',c,'verts');
  });
  const extras=solo?undefined:{crown:+info.crown.toFixed(4),eyes:info.eyes.map(e=>e.map(v=>+v.toFixed(4))),female:info.sex==='female',child:!!info.child,age:info.age,grey:info.grey || 0,groups};
  if (!solo) console.log('  ',groups.length,'groups');
  if (groups.length>24) throw new Error(name+': more than 24 groups');
  gltf.scenes[0].nodes.push(gltf.nodes.push({name,children,...(extras?{extras}:{})})-1);
}
const bin=Buffer.concat(chunks);
gltf.buffers=[{byteLength:bin.length},{byteLength:plain,extensions:{EXT_meshopt_compression:{fallback:true}}}];
let json=Buffer.from(JSON.stringify(gltf));
json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,0x20)]);
const header=Buffer.alloc(12);header.writeUInt32LE(0x46546C67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);
const ch=(len,type)=>{const b=Buffer.alloc(8);b.writeUInt32LE(len,0);b.write(type,4,'binary');return b;};
await writeFile('public/assets/game/people-2.glb',Buffer.concat([header,ch(json.length,'JSON'),json,ch(bin.length,'BIN\0'),bin]));
console.log('people-2.glb',28+json.length+bin.length,'geometry',bin.length-gltf.images.reduce((n,i)=>n+gltf.bufferViews[i.bufferView].byteLength,0));
