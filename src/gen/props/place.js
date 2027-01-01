// Where street furniture may stand: every piece has a footprint and asks the tile's clearance record.
import {spaceOf} from '../../world/clearance.js';
import {fixedOf} from '../../core/fixed.js';
import {hashPoint} from '../../core/rng.js';

// Local finishes repeat across neighbouring stops and benches. A fixed grid
// avoids changing a block's furniture when it is loaded through another tile.
const finishes={
  cafe:[[1,1,1],[.87,1.1,1.12],[1.07,.87,.72]],
  bench:[[1,1,1],[.71,.62,.55],[1.11,1.2,1.27]],
  bin:[[1,1,1],[.49,1.03,.73],[.48,.55,.59]],
  planter:[[1,1,1],[1.16,.77,.61],[.71,.81,.82]],
  bikerack:[[1,1,1],[.16,.30,.35],[.11,.39,.63]],
};

export class Rows {
  constructor() {this.kinds=new Map();}
  add(kind,x,y,z,yaw,{sx=1,sy=1,sz=1,variant=0,tint=[1,1,1],extra=0}={}) {
    if (!this.kinds.has(kind)) this.kinds.set(kind,[]);
    this.kinds.get(kind).push(x,y,z,yaw,sx,sy,sz,variant,...tint,extra);
  }
  packets() {return [...this.kinds].map(([kind,d])=>({kind,count:d.length/12,data:new Float32Array(d)}));}
}

// Footprints: r a disc, or [half across, half along the facing]; class and height for the record.
const FOOT={'sign.stop':['sign',.36,2.6],'sign.yield':['sign',.42,2.6],'sign.oneway':['sign',.4,2.5],'sign.street':['sign',.47,2.9],'sign.crossing':['sign',.42,2.6],'sign.speed':['sign',.32,2.6],'sign.curve':['sign',.42,2.6],'sign.curve.left':['sign',.42,2.6],'sign.chevron':['sign',.26,2],'sign.chevron.left':['sign',.26,2],'sign.arrows':['sign',[.62,.1],1.9],'sign.delineator':['sign',.08,1.25],'sign.bus':['sign',.25,2.6],'sign.route':['sign',.4,3],
  cafe:['furniture',[1.03,.47],.9],'lot.bollard':['furniture',.135,1.05],
  'signal.mast':['signal',.3,7],'signal.span':['signal',.3,7],'signal.walk':['signal',.25,3.2],'utility.cabinet':['cabinet',[.6,.45],1.6],hydrant:['hydrant',.22,.9],mailbox:['mailbox',.24,1.3],'mailbox.brick':['mailbox',.36,1.4],'mailbox.tan':['mailbox',.36,1.4],'mailbox.iron':['mailbox',.24,1.4],'mailbox.white':['mailbox',.24,1.4],'mailbox.cluster':['furniture',[.5,.4],1.6],
  'utility.transformer':['cabinet',[.77,.63],1.35],
  'lamp.street':['lamp',.2,9],'lamp.residential':['lamp',.2,5.5],'lamp.highway':['lamp',.25,11.9],'lamp.flood':['lamp',.35,16],'pole.utility':['pole',.2,10.5],'pole.line':['pole',.2,10.5],'pole.single':['pole',.2,10.5],'pole.tap':['pole',.2,10.5],'pole.catenary':['lamp',.2,8.3],pylon:['tower',2,20],
  'flats.pen':['cabinet',[2,1.7],1.9],'flats.sign':['sign',[1.35,.35],1.7],
  'sign.gate':['sign',[2.2,.42],1.8],'lamp.walk':['lamp',.2,4.3],'lamp.acorn':['lamp',.2,4.2],'rack.row':['furniture',[2.25,.95],1],'help.point':['furniture',.3,2.8],'art.figure':['furniture',[.85,.85],3.5],'art.plates':['furniture',[1.15,1.15],3.6],'art.stone':['furniture',[.85,.7],1.7],'fountain.round':['furniture',2.7,2.1],'sign.hall':['sign',[1.05,.2],1.5],'flag.row':['pole',.25,10.5],
  bench:['furniture',[.92,.38],1],bin:['furniture',.34,1.1],planter:['furniture',.62,1],newspaper:['furniture',[.5,.35],1.2],'board.menu':['furniture',[.33,.3],1.1],bikerack:['furniture',[.85,.4],1],shelter:['shelter',[1.75,.85],2.7]};
export const footOf=kind=>FOOT[kind] ?? ['furniture',.3,1.5];
/** The plan shape of a piece: `yaw` is its facing about +y, its local x runs across. */
export function shapeOf(kind,x,z,yaw=0) {
  const [,size]=footOf(kind);
  return typeof size==='number'?{x,z,r:size}:{x,z,ux:Math.cos(yaw),uz:-Math.sin(yaw),hu:size[0],hv:size[1]};
}

export class Placer {
  constructor(tile) {
    const [w,n,e,s]=tile.bounds;
    Object.assign(this,{tile,space:spaceOf(tile),rows:new Rows(),colliders:[],taken:[]});
    this.own=(x,z)=>x>=w && x<e && z>=n && z<s;
  }
  /** Keeps like things apart. */
  clear(x,z,r) {
    const r2=r*r;
    for (const p of this.taken) {
      const dx=p[0]-x,dz=p[1]-z;
      if (dx*dx+dz*dz<r2) return false;
    }
    return true;
  }
  fits(kind,x,z,yaw=0,options={}) {
    const [cls,,tall]=footOf(kind);
    const shape=shapeOf(kind,x,z,yaw);
    if (kind==='hydrant') options={on:['ground','gravel','dirt','hard'],soft:.15,...options};
    if (!this.space.known(x,z) || this.space.blocker(cls,shape,{y1:tall,...options})) return false;
    // What has a broad foot stands on level ground.
    if (!shape.hu) return true;
    const h=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>this.tile.height(x+shape.ux*shape.hu*a-shape.uz*shape.hv*b,z+shape.uz*shape.hu*a+shape.ux*shape.hv*b));
    return Math.max(...h)-Math.min(...h)<(options.step ?? .22);
  }
  /** Nudges a wish outward until the piece's whole foot fits. */
  settle(kind,x,z,ox,oz,{yaw=0,max=3.2,...options}={}) {
    for (let d=0;d<=max;d+=.2) if (this.fits(kind,x+ox*d,z+oz*d,yaw,options)) return [x+ox*d,z+oz*d];
    return null;
  }
  /** Records the piece; emits it where this tile owns the spot. */
  place(kind,at,yaw,options,r=.09,h=3) {
    if (!at || !this.space.known(...at)) return false;
    if (this.own(...at)) return this.stand(kind,at,yaw,options,r,h);
    this.space.claim(footOf(kind)[0],shapeOf(kind,...at,yaw),{id:kind,y1:footOf(kind)[2]*(options?.sy ?? 1)});
    this.taken.push(at);
    return false;
  }
  /** Records and emits the piece, whoever owns the spot: for one that another rule gives to this tile. */
  stand(kind,at,yaw,options,r=.09,h=3) {
    const {tile}=this,[cls,,tall]=footOf(kind),[x,z]=at;
    this.space.claim(cls,shapeOf(kind,x,z,yaw),{id:kind,y1:tall*(options?.sy ?? 1)});
    this.taken.push(at);
    const y=tile.height(x,z),palette=finishes[kind];
    if (palette && !options?.tint) {
      const [u,v]=fixedOf(x,z,tile.origin),index=hashPoint(Math.floor(u/240),Math.floor(v/240),53)%palette.length;
      options={...options,tint:palette[index]};
    }
    this.rows.add(kind,x,y,z,yaw,options);
    if (r) this.pole(x,z,r,h,kind,y);
    return true;
  }
  /** Records a piece drawn by the caller; true where this tile owns the spot. */
  reserve(kind,at,yaw=0) {
    const [cls,,tall]=footOf(kind);
    this.space.claim(cls,shapeOf(kind,...at,yaw),{id:kind,y1:tall});
    this.taken.push(at);
    return this.own(...at);
  }
  pole(x,z,r,h,kind='pole',y=this.tile.height(x,z)) {
    this.colliders.push({type:'cylinder',kind,x,z,r,y0:y-.3,y1:y+h,instance:{kind}});
  }
}
