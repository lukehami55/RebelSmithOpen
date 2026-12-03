import {insideShape,ringDistance,rectFrame} from '../recreation/geometry.js';
import {Bins} from '../ground/lots/stalls.js';

// Delivery depots commonly have a dedicated van apron alongside employee parking.
// A bank of uniformly painted long roofs provides the distinction between the two.
function paintedVans(im,box,building) {
  // One shared metre raster. The two vehicle headings are orthogonal to the
  // loading building, so the second pass reads columns of the same image.
  const f=rectFrame(building.outer),out=[],rgb=[0,0,0];
  const corners=[[box[0],box[1]],[box[2],box[1]],[box[2],box[3]],[box[0],box[3]]];
  const us=corners.map(([x,z])=>x*f.ux+z*f.uz),vs=corners.map(([x,z])=>z*f.ux-x*f.uz);
  const u0=Math.floor(Math.min(...us)),v0=Math.floor(Math.min(...vs));
  const nx=Math.ceil(Math.max(...us))-u0+1,nz=Math.ceil(Math.max(...vs))-v0+1;
  const mask=new Uint8Array(nx*nz),tone=new Uint8Array(nx*nz);
  for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
    const u=u0+i,v=v0+j,x=f.ux*u-f.uz*v,z=f.uz*u+f.ux*v;
    if (x<box[0] || x>box[2] || z<box[1] || z>box[3]) continue;
    const c=im.color(x,z,rgb);if (!c) continue;
    const k=j*nx+i;tone[k]=c[0];
    mask[k]=c[2]>75 && c[2]-c[0]>23 && c[2]>c[1]+7?1:Math.min(c[0],c[1],c[2])>172 && Math.max(c[0],c[1],c[2])-Math.min(c[0],c[1],c[2])<35?2:0;
  }
  for (const cross of [false,true]) {
    const length=cross?nz:nx,width=cross?nx:nz,step=cross?nx:1,side=cross?1:nx;
    const dx=cross?-f.uz:f.ux,dz=cross?f.ux:f.uz;
    for (let j=2;j<width-2;j++) {
      let begin=0,n=0,edges=0,last=0;
      for (let i=0;i<length;i++) {
        const k=j*side+i*step,type=mask[k];
        if (type!==last || !type) {
          if (n>=(last===1?5:6) && n<=8 && edges>=3) {
            const m=(begin+i-1)/2,u=u0+(cross?j:m),v=v0+(cross?m:j);
            out.push({x:f.ux*u-f.uz*v,z:f.uz*u+f.ux*v,dx,dz,l:n,w:2.1,yaw:Math.atan2(dx,dz),type:last,score:edges/n});
          }
          n=0;edges=0;
        }
        if (type) {
          if (!n) begin=i;n++;
          if (mask[k-2*side]!==type || mask[k+2*side]!==type ||
            Math.abs(tone[k]-tone[k-2*side])+Math.abs(tone[k]-tone[k+2*side])>52) edges++;
        }
        last=type;
      }
    }
  }
  return out;
}
export function deliveryRows(tile,depots,box) {
  const im=tile.imagery;
  const buildings=tile.vectors.nearBuildings ?? [],bins=new Bins(12),kept=new Bins(12),parts=[];
  const body=paintedVans(im,box,depots[0].q);
  for (const o of body) {
    if (buildings.some(b=>o.x>b.box[0] && o.x<b.box[2] && o.z>b.box[1] && o.z<b.box[3] && insideShape(o.x,o.z,b))) continue;
    if (!depots.some(c=>ringDistance(o.x,o.z,c.q.outer)<=c.reach)) continue;
    bins.add(o);o.valid=true;
  }
  for (const o of body.sort((a,b)=>(b.score ?? 1)-(a.score ?? 1))) {
    if (!o.valid) continue;
    let peers=0,pitch=12;
    for (const q of bins.near(o.x,o.z,16)) {
      if (q===o || q.type!==o.type || Math.abs(q.dx*o.dx+q.dz*o.dz)<.965 || Math.abs(q.l-o.l)>1.45) continue;
      const x=q.x-o.x,z=q.z-o.z,v=Math.abs(x*o.dz-z*o.dx);
      if (v>2.25 && v<13 && Math.abs(x*o.dx+z*o.dz)<2.4) {peers++;pitch=Math.min(pitch,v);}
    }
    if (peers<3) continue;
    let duplicate=false;
    for (const q of kept.near(o.x,o.z,6)) if (Math.abs((o.x-q.x)*o.dx+(o.z-q.z)*o.dz)<4.7 && Math.abs((o.z-q.z)*o.dx-(o.x-q.x)*o.dz)<2.45) duplicate=true;
    if (!duplicate) {kept.add(o);parts.push({...o,pitch,kind:'cargoVan',colour:o.type===1?'blue':'white',confidence:.88});}
  }
  return parts;
}
