// The height files are packed by LZW over differences, and the reader's own unpacker takes them bit by bit and byte by byte through growing
// lists: half of all that a worker did between a survey's answer and the ground. Here a code stands for a stretch of what is unpacked already
// (where it began and how long it is), so it is copied from there. The same bytes come out (lzw.test.js holds both against each other).
import {addDecoder} from 'geotiff';

const CLEAR=256,END=257,LAST=4096;
const starts=new Int32Array(LAST+1),sizes=new Int32Array(LAST+1);
/** Unpacks a block. room: how many bytes it should come to; it grows where that is wrong. */
export function unpackLzw(packed,room=packed.length*4) {
  let out=new Uint8Array(Math.max(16,room)),n=0,known=258,bits=9,held=0,have=0,at=0,from=-1,length=0;
  const end=packed.length;
  for (;;) {
    // A code that begins past the end is the end; one cut short by it is filled up with noughts.
    if (at>=end && have<=0) break;
    while (have<bits) {held=held<<8 | (at<end?packed[at]:0);at++;have+=8;}
    have-=bits;
    const code=held>>>have;
    held&=(1<<have)-1;
    if (at>end && have<(at-end)*8) have=0; // what is left of it is filling
    if (code===END) break;
    if (code===CLEAR) {known=258;bits=9;from=-1;continue;}
    if (code<CLEAR) {
      if (n>=out.length) out=grown(out,n+1);
      if (from>=0 && known<LAST) {starts[known]=from;sizes[known]=length+1;known++;}
      from=n;length=1;
      out[n++]=code;
    } else {
      let source,size;
      const fresh=code>=known;
      if (fresh) {
        if (from<0 || code>known) throw new Error(`Invalid LZW code: ${code}`);
        source=from;size=length+1;
      } else {source=starts[code];size=sizes[code];}
      if (n+size>out.length) out=grown(out,n+size);
      // Of a code not known yet the last byte is the first one written here: one after another, never as a block.
      if (size<24 || source+size>n) for (let i=0;i<size;i++) out[n+i]=out[source+i];
      else out.copyWithin(n,source,source+size);
      if (from>=0 && known<LAST) {starts[known]=from;sizes[known]=length+1;known++;}
      from=n;length=size;
      n+=size;
    }
    if (known+1>=1<<bits) {if (bits===12) from=-1;else bits++;}
  }
  return n===out.length?out:out.slice(0,n);
}
function grown(out,least) {const more=new Uint8Array(Math.max(least,out.length*2));more.set(out);return more;}

/** Undoes the differences along each row: of whole numbers, or of the bytes of real ones, highest bytes first. */
export function undoDifferences(block,{predictor,width,height,bits,samples}) {
  const deep=bits/8,row=width*samples*deep;
  if (predictor===2) {
    const list=bits===8?block:bits===16?new Uint16Array(block.buffer):bits===32?new Uint32Array(block.buffer):null,wide=width*samples;
    if (!list) throw new Error(`Predictor 2 not allowed with ${bits} bits per sample.`);
    for (let r=0,o=0;r<height && o<list.length;r++,o+=wide) for (let i=o+samples;i<o+wide;i++) list[i]+=list[i-samples];
    return block;
  }
  if (predictor!==3) throw new Error(`Unknown predictor ${predictor}`);
  const copy=new Uint8Array(row),count=width*samples;
  for (let r=0,o=0;r<height && o<block.length;r++,o+=row) {
    for (let i=0;i<row;i++) copy[i]=i<samples?block[o+i]:block[o+i]+copy[i-samples];
    for (let b=0;b<deep;b++) for (let i=0,q=o+b,p=(deep-b-1)*count;i<count;i++,q+=deep) block[q]=copy[p+i];
  }
  return block;
}

class Lzw {
  constructor(parameters) {this.parameters=parameters;}
  async decode(buffer) {
    const {tileWidth:width,tileHeight:height,predictor,bitsPerSample,planarConfiguration}=this.parameters;
    const list=typeof bitsPerSample==='number'?[bitsPerSample]:Array.from(bitsPerSample),bits=list[0],samples=planarConfiguration===2?1:list.length;
    const block=unpackLzw(new Uint8Array(buffer),Math.ceil(width*height*samples*bits/8));
    if (predictor && predictor!==1) {
      if (bits%8 || list.some(b=>b!==bits)) throw new Error('Differences of samples of uneven size');
      undoDifferences(block,{predictor,width,height,bits,samples});
    }
    return block.buffer;
  }
}
addDecoder(5,async()=>Lzw);
