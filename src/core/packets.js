// The only shapes that cross from worker generators to the renderer.
//
// MeshPacket  {material, position:Float32Array, normal?, uv?, color?, index, castShadow, receiveShadow,
//              extra?:{name:{array,itemSize,normalized}}, lod:'near'|'all', bounds:[x0,y0,z0,x1,y1,z1]}
// InstancePacket {kind, count, data:Float32Array} with STRIDE floats per instance:
//              x,y,z, yaw, scaleX,scaleY,scaleZ, variant, r,g,b (linear tint), extra
// Collider    {type:'prism',ring:[[x,z]...],y0,y1,kind} | {type:'cylinder',x,z,r,y0,y1,kind}
export const STRIDE=12;

export class MeshBuilder {
  constructor(material,{uv=false,color=false,castShadow=false,receiveShadow=true,lod='all'}={}) {
    Object.assign(this,{material,castShadow,receiveShadow,lod});
    this.p=[];this.n=[];this.i=[];
    this.t=uv?[]:null;this.c=color?[]:null;
  }
  get count() {return this.p.length/3;}
  vertex(x,y,z,nx,ny,nz,u=0,v=0,color=null) {
    this.p.push(x,y,z);this.n.push(nx,ny,nz);
    this.t?.push(u,v);
    this.c?.push(...(color ?? [1,1,1]));
    return this.p.length/3-1;
  }
  triangle(a,b,c) {this.i.push(a,b,c);}
  // Counter-clockwise seen from the front face. Flat normal computed from the corners.
  quad(a,b,c,d,uvs=null,color=null) {
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const l=Math.hypot(nx,ny,nz) || 1;nx/=l;ny/=l;nz/=l;
    const base=this.count;
    [a,b,c,d].forEach((p,k)=>this.vertex(p[0],p[1],p[2],nx,ny,nz,uvs?uvs[k][0]:0,uvs?uvs[k][1]:0,color));
    this.i.push(base,base+1,base+2,base,base+2,base+3);
  }
  packet() {
    if (!this.i.length) return null;
    const position=new Float32Array(this.p),bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    for (let k=0;k<position.length;k+=3) for (let a=0;a<3;a++) {
      bounds[a]=Math.min(bounds[a],position[k+a]);bounds[a+3]=Math.max(bounds[a+3],position[k+a]);
    }
    const normal=Int16Array.from(this.n,v=>Math.round(Math.max(-1,Math.min(1,v))*32767));
    return {material:this.material,position,normal,uv:this.t && new Float32Array(this.t),
      color:this.c && Uint8Array.from(this.c,v=>Math.round(Math.max(0,Math.min(1,v))*255)),
      index:this.count>65535?new Uint32Array(this.i):new Uint16Array(this.i),
      castShadow:this.castShadow,receiveShadow:this.receiveShadow,lod:this.lod,bounds};
  }
}

export function transferables(packets) {
  const out=new Set();
  const visit=value=>{
    if (ArrayBuffer.isView(value)) out.add(value.buffer);
    else if (Array.isArray(value)) {if (typeof value[0]==='object') value.forEach(visit);}
    else if (value && typeof value==='object') Object.values(value).forEach(visit);
  };
  visit(packets);
  return [...out];
}
