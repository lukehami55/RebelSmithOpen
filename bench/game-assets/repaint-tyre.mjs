// node repaint-tyre.mjs <model.glb> <out.glb> <folder repaint-tyre.py wrote to>: the marks' pictures replaced in the model.
import {readFileSync,writeFileSync} from 'node:fs';
const dir=process.argv[4],b=readFileSync(process.argv[2]),jl=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+jl)),bin=b.subarray(28+jl,28+jl+b.readUInt32LE(20+jl));
const swap={3:[dir+'/none.png','image/png'],10:[dir+'/none.png','image/png'],11:[dir+'/tyre-side.jpg','image/jpeg']};
const viewOf=new Map(j.images.map((m,i)=>[m.bufferView,i])),out=[];let at=0;
j.bufferViews.forEach((v,k)=>{const i=viewOf.get(k),s=swap[i],mo=v.extensions?.EXT_meshopt_compression;
  const put=d=>{while (at%8) {out.push(Buffer.alloc(1));at++;}const o=at;out.push(d);at+=d.length;return o;};
  if (mo) {if (mo.buffer===0) mo.byteOffset=put(bin.subarray(mo.byteOffset ?? 0,(mo.byteOffset ?? 0)+mo.byteLength));if (v.buffer===0) throw new Error('fallback in file');return;}
  if (v.buffer) throw new Error('other buffer');
  const d=s?readFileSync(s[0]):bin.subarray(v.byteOffset ?? 0,(v.byteOffset ?? 0)+v.byteLength);
  v.byteOffset=put(d);v.byteLength=d.length;if (s) j.images[i].mimeType=s[1];});
j.textures.forEach(t=>{const e=t.extensions?.KHR_texture_basisu;if (e && swap[e.source]) {t.source=e.source;delete t.extensions;}});
const side=j.materials.find(m=>m.name==='Tireside');delete side.pbrMetallicRoughness.baseColorTexture;side.pbrMetallicRoughness.baseColorFactor=[.013,.013,.013,1];
while (at%4) {out.push(Buffer.alloc(1));at++;}
j.buffers[0].byteLength=at;let js=Buffer.from(JSON.stringify(j));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);
const h=Buffer.alloc(20),h2=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+js.length+at,8);h.writeUInt32LE(js.length,12);h.write('JSON',16);h2.writeUInt32LE(at);h2.write('BIN\0',4);
writeFileSync(process.argv[3],Buffer.concat([h,js,h2,...out]));console.log('wrote',28+js.length+at);
