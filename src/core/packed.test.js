import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {transformSync} from 'esbuild';
import {deflateSync} from 'fflate';
import {unpack} from './packed.js';
import {bedrockAt} from './bedrock.js';
import {regionAt} from './region.js';
import {hashString} from './rng.js';
import {standAt} from '../gen/vegetation/woods.js';
import config from '../../vite.config.js';

test('packed run lengths come back byte for byte',()=>{
  const bytes=Uint8Array.from({length:70000},(_,i)=>i*i%251);
  assert.deepEqual(unpack(Buffer.from(deflateSync(bytes,{level:9})).toString('base64')),bytes);
});
test('the maps of the country read as before they were packed',()=>{
  // One figure over a lattice of 2,900 places each, taken from the maps as run lengths in plain base64.
  const sum=f=>{let h=0;for (let y=25;y<49.5;y+=.5) for (let x=-124.5;x<-66;x+=1) h=hashString(h+String(f(y,x)));return h;};
  assert.deepEqual([bedrockAt,(y,x)=>JSON.stringify(regionAt(y,x)),standAt].map(sum),[1279779284,2146330860,3378457562]);
});
test('scripts are written in one-byte letters',async()=>{
  assert.equal((await config({command:'serve'})).esbuild.charset,'ascii');
  // Escapes reach texts, not patterns: a pattern has to be written with its own.
  const kept=readdirSync('src',{recursive:true}).filter(f=>f.endsWith('.js') && !f.endsWith('.test.js')).filter(f=>{
    const text=readFileSync(`src/${f}`,'utf8');
    return /[^\x00-\xff]/.test(text) && /[^\x00-\xff]/.test(transformSync(text,{charset:'ascii',legalComments:'none',minify:true}).code);
  });
  assert.deepEqual(kept,[]);
});
