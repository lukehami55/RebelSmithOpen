// What the country is made of: the USGS State Geologic Map Compilation as ten kinds on a 1/40 degree raster (tools/bedrock.py).
// It says which rock would show at a place, never that any does show: that is read from the ground itself (gen/rock/find.js).
import raster from '../../public/assets/bedrock.json' with {type:'json'};
import {unpack} from './packed.js';

const {west,north,width,height,scale,kinds}=raster;
let cells=null;
function decode() {
  const bytes=unpack(raster.runs),out=new Uint8Array(width*height);
  let at=0;
  for (let i=0;i<bytes.length;) {
    const byte=bytes[i++];
    let count=byte>>4;
    if (!count) for (let shift=0,more=1;more;shift+=7) {
      const b=bytes[i++];
      count|=(b&127)<<shift;more=b&128;
    }
    out.fill(byte&15,at,at+=count);
  }
  if (at!==out.length) throw Error('Invalid bedrock raster length');
  return out;
}
/** The kind mapped at a place: 'none' (water, or outside the map), 'loose' (sand, clay, gravel, till) or a rock. */
export function bedrockAt(lat,lon) {
  const x=Math.floor((lon-west)*scale),y=Math.floor((north-lat)*scale);
  if (!(x>=0 && x<width && y>=0 && y<height)) return 'none';
  return kinds[(cells ??=decode())[y*width+x]];
}
/**
 * The rock a face at this place would be of. Maps of the surface show river gravel and glacial till over whatever stands beside
 * them, so under loose ground it is the nearest rock mapped within some 5 km; null where there is none.
 */
export function rockAt(lat,lon) {
  const own=bedrockAt(lat,lon);
  if (own!=='none' && own!=='loose') return own;
  let best=null,least=Infinity;
  const across=Math.cos(lat*Math.PI/180);
  for (let j=-2;j<=2;j++) for (let i=-2;i<=2;i++) {
    const kind=bedrockAt(lat+j/scale,lon+i/scale),d=Math.hypot(i*across,j);
    if (kind!=='none' && kind!=='loose' && d<least) {least=d;best=kind;}
  }
  return best;
}
