import test from 'node:test';
import assert from 'node:assert/strict';
import Library from '../../node_modules/geotiff/dist-module/compression/lzw.js';
import {getDecoder} from 'geotiff';
import {unpackLzw} from './lzw.js';

/** Packs bytes the way a height file is packed (codes one step early, a clear before the table is full, or none). */
function pack(bytes,{clear=true}={}) {
  const out=[];
  let held=0,have=0,bits=9,table=new Map(),next=258;
  const put=code=>{for (let b=bits-1;b>=0;b--) {held=held<<1|code>>b&1;if (++have===8) {out.push(held);held=have=0;}}};
  put(256);
  let word='';
  const codeOf=w=>w.length===1?w.charCodeAt(0):table.get(w);
  for (const byte of bytes) {
    const c=String.fromCharCode(byte);
    if (!word || table.has(word+c)) {word+=c;continue;}
    put(codeOf(word));
    if (next<4095) table.set(word+c,next++);
    if (next+0>=(1<<bits) && bits<12) bits++;
    if (clear && next>=4094) {put(256);table=new Map();next=258;bits=9;}
    word=c;
  }
  if (word) put(codeOf(word));
  put(257);
  while (have) {held<<=1;if (++have===8) {out.push(held);have=0;}}
  return Uint8Array.from(out);
}
const seeded=seed=>()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32;
const libraryOf=packed=>new Uint8Array(new Library({}).decodeBlock(packed.slice().buffer));
const quietly=work=>{const warn=console.warn;console.warn=()=>{};try {return work();} catch (error) {return 'error';} finally {console.warn=warn;}};

test('a packed block comes out as the bytes that went in',()=>{
  const random=seeded(5);
  for (const spread of [1,2,5,40,256]) for (const n of [1,2,3,700,40000]) {
    const bytes=Uint8Array.from({length:n},()=>random()*spread),packed=pack(bytes);
    assert.deepEqual(libraryOf(packed),bytes,`the packer itself, ${spread} ${n}`);
    assert.deepEqual(unpackLzw(packed,n),bytes);
    assert.deepEqual(unpackLzw(packed,3),bytes,'the size guessed too small');
    assert.deepEqual(unpackLzw(packed,n*2),bytes,'and too large');
  }
});

test('cut short it reads as the library does, and what is no packed block it refuses or reads alike',()=>{
  const random=seeded(9),bytes=Uint8Array.from({length:3000},()=>random()*9),packed=pack(bytes);
  for (let k=1;k<packed.length;k+=7) assert.deepEqual(unpackLzw(packed.slice(0,k),50),quietly(()=>libraryOf(packed.slice(0,k))),`cut at ${k}`);
  let read=0;
  for (let t=0;t<300;t++) {
    const noise=Uint8Array.from({length:60+t*9},()=>random()*(t%2?256:40)),want=quietly(()=>libraryOf(noise)),got=quietly(()=>unpackLzw(noise,100));
    if (got==='error') continue; // a code nobody has made yet: the library reads noughts there
    assert.deepEqual(got,want,`noise ${t}`);
    read++;
  }
  assert.ok(read>5);
});

test('differences are undone as the library undoes them',async()=>{
  const {applyPredictor}=await import('../../node_modules/geotiff/dist-module/predictor.js'),random=seeded(3);
  for (const [predictor,bits,samples,planar] of [[1,32,1,1],[2,8,1,1],[2,8,3,1],[2,16,1,1],[2,16,4,1],[2,32,1,1],[3,32,1,1],[3,32,2,1],[3,64,1,1],[3,16,1,1],[2,16,3,2]]) {
    const width=33,height=17,per=planar===2?1:samples,bytes=Uint8Array.from({length:width*height*per*bits/8},()=>random()*random()*256);
    const decoder=await getDecoder(5,{tileWidth:width,tileHeight:height,predictor,bitsPerSample:Uint16Array.from({length:samples},()=>bits),planarConfiguration:planar});
    const got=new Uint8Array(await decoder.decode(pack(bytes).buffer)),want=new Uint8Array(applyPredictor(bytes.slice().buffer,predictor,width,height,Array(samples).fill(bits),planar));
    assert.deepEqual(got,want,`${predictor} ${bits} ${samples} ${planar}`);
  }
});
