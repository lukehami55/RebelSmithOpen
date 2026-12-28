import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {flecks,png} from '../../../tools/flecks.mjs';

test('the chinks of a crown: the stored picture is what the tool makes, it closes on itself, and two looks at it open an eighth of the shade',()=>{
  const grey=flecks(),n=Math.sqrt(grey.length),file=readFileSync(new URL('../../../public/assets/vegetation/flecks.png',import.meta.url));
  // (Unpacked: how tightly it is packed is the packer's affair.)
  const rows=b=>{const at=b.indexOf('IDAT');return inflateSync(b.subarray(at+4,at+4+b.readUInt32BE(at-4)));};
  assert.ok(rows(file).equals(rows(png(grey,n))));
  assert.ok(file.length<100e3);
  // Across the seam it steps no more than inside.
  const step=(i,j)=>{let sum=0;for (let k=0;k<n;k++) sum+=Math.abs(grey[k*n+i]-grey[k*n+j]);return sum/n;};
  assert.ok(step(0,n-1)<1.6*step(n>>1,(n>>1)-1)+1);
  const share=least=>grey.reduce((sum,v)=>sum+(v/255>least),0)/grey.length,both=1-(1-share(.505))*(1-share(.36));
  assert.ok(both>.1 && both<.15,`${both}`);
});
