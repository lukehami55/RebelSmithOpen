// The creature's skeleton as plain numbers: every bone stands unturned in its bind pose, so a turn is always said in the body's own
// axes (x to its left, y up, z ahead). Poses are angles in degrees [nod, turn, lean]; springs carry them, so nothing here ever jumps.
import {Quaternion,Vector3} from 'three';

export const RAD=Math.PI/180;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

/** Follows a target with weight: f cycles a second, z damping (under 1 overshoots), r how soon it starts (1 at once, below 0 winds up first). */
export class Follow {
  constructor(f=1,z=1,r=0,value=0) {this.y=this.x=value;this.v=0;this.tune(f,z,r);}
  tune(f,z,r=0) {this.k1=z/(Math.PI*f);this.k2=1/((2*Math.PI*f)**2);this.k3=r*z/(2*Math.PI*f);return this;}
  set(value) {this.y=this.x=value;this.v=0;return this;}
  step(x,dt) {
    const xd=(x-this.x)/dt;
    this.x=x;
    const k2=Math.max(this.k2,dt*dt/2+dt*this.k1/2,dt*this.k1);
    this.y+=dt*this.v;
    this.v+=dt*(x+this.k3*xd-this.y-this.k1*this.v)/k2;
    return this.y;
  }
}

const qa=new Quaternion(),qb=new Quaternion(),va=new Vector3(),vb=new Vector3(),vc=new Vector3(),vd=new Vector3(),X=new Vector3(),Y=new Vector3(),Z=new Vector3();
/** Turn, then lean, then nod, in degrees. */
export function turnOf(out,nod,turn,lean) {
  const a=nod*RAD/2,b=turn*RAD/2,c=lean*RAD/2,c1=Math.cos(a),s1=Math.sin(a),c2=Math.cos(b),s2=Math.sin(b),c3=Math.cos(c),s3=Math.sin(c);
  return out.set(s1*c2*c3+c1*s2*s3,c1*s2*c3+s1*c2*s3,c1*c2*s3-s1*s2*c3,c1*c2*c3-s1*s2*s3);
}
/** The turn whose z looks along `z` and whose y lies nearest `up`. */
export function facing(out,z,up) {
  Z.copy(z).normalize();
  X.crossVectors(up,Z);
  if (X.lengthSq()<1e-8) X.set(1,0,0);
  X.normalize();Y.crossVectors(Z,X);
  const m00=X.x,m11=Y.y,m22=Z.z,t=m00+m11+m22;
  if (t>0) {const s=Math.sqrt(t+1)*2;return out.set((Y.z-Z.y)/s,(Z.x-X.z)/s,(X.y-Y.x)/s,s/4);}
  if (m00>m11 && m00>m22) {const s=Math.sqrt(1+m00-m11-m22)*2;return out.set(s/4,(Y.x+X.y)/s,(Z.x+X.z)/s,(Y.z-Z.y)/s);}
  if (m11>m22) {const s=Math.sqrt(1+m11-m00-m22)*2;return out.set((Y.x+X.y)/s,s/4,(Z.y+Y.z)/s,(Z.x-X.z)/s);}
  const s=Math.sqrt(1+m22-m00-m11)*2;
  return out.set((Z.x+X.z)/s,(Z.y+Y.z)/s,s/4,(X.y-Y.x)/s);
}

export class Rig {
  /** bones: [{name, parent, at:[x,y,z]}], parents first. */
  constructor(bones) {
    this.names=bones.map(b=>b.name);
    this.index=Object.fromEntries(this.names.map((n,i)=>[n,i]));
    this.parent=bones.map(b=>b.parent==null?-1:this.index[b.parent]);
    this.bind=bones.map(b=>new Vector3(...b.at));
    this.offset=bones.map((b,i)=>this.parent[i]<0?this.bind[i].clone():this.bind[i].clone().sub(this.bind[this.parent[i]]));
    this.local=bones.map(()=>new Quaternion());
    this.shift=bones.map(()=>new Vector3());
    this.scale=bones.map(()=>new Vector3(1,1,1));
    this.p=bones.map((b,i)=>this.bind[i].clone());
    this.q=bones.map(()=>new Quaternion());
    this.kids=bones.map((b,i)=>bones.map((_,k)=>k).filter(k=>this.parent[k]===i));
  }
  /** World places and turns, from `from` down. */
  solve(from=0) {
    if (from===0) {for (let i=0;i<this.names.length;i++) this.one(i);return;}
    this.one(from);
    for (const k of this.kids[from]) this.solve(k);
  }
  one(i) {
    const j=this.parent[i];
    if (j<0) {this.p[i].copy(this.offset[i]).add(this.shift[i]);this.q[i].copy(this.local[i]);return;}
    this.p[i].copy(this.offset[i]).add(this.shift[i]).applyQuaternion(this.q[j]).add(this.p[j]);
    this.q[i].multiplyQuaternions(this.q[j],this.local[i]);
  }
  /** A place of the bind pose, carried by a bone. */
  carry(out,bone,x,y,z) {const i=this.index[bone];return out.set(x,y,z).sub(this.bind[i]).applyQuaternion(this.q[i]).add(this.p[i]);}
  way(out,bone,x,y,z) {return out.set(x,y,z).applyQuaternion(this.q[this.index[bone]]);}
  /** Where a place of the world lies in the bind pose of a bone. */
  bindOf(out,bone,at) {const i=this.index[bone];return out.copy(at).sub(this.p[i]).applyQuaternion(qa.copy(this.q[i]).invert()).add(this.bind[i]);}
  /** Gives a bone a turn in the world; its children follow with solve(). */
  aim(i,q) {
    const j=this.parent[i];
    if (j<0) this.local[i].copy(q);else this.local[i].copy(this.q[j]).invert().multiply(q);
    this.solve(i);
  }
  /** Two bones reach for a place: root a, middle b, end c. `pole` is the way the middle joint should point. soft: how straight it may get. */
  reach(a,b,c,target,pole,weight=1,soft=.992) {
    const [ia,ib,ic]=[this.index[a],this.index[b],this.index[c]];
    const la=va.copy(this.bind[ib]).sub(this.bind[ia]).length(),lb=va.copy(this.bind[ic]).sub(this.bind[ib]).length();
    const to=va.copy(target).sub(this.p[ia]);
    let d=to.length();
    const most=(la+lb)*soft;
    // close to full stretch the limb gives a little instead of snapping straight
    const from=most*.94;
    if (d>from) d=from+(most-from)*(1-Math.exp(-(d-from)/(most-from)));
    d=Math.max(d,Math.abs(la-lb)*1.02);
    to.normalize();
    const cos=clamp((la*la+d*d-lb*lb)/(2*la*d),-1,1),sin=Math.sqrt(1-cos*cos);
    const side=vb.copy(pole).addScaledVector(to,-pole.dot(to)).normalize();
    const knee=vc.copy(to).multiplyScalar(cos*la).addScaledVector(side,sin*la); // from the root
    const end=vd.copy(to).multiplyScalar(d).sub(knee);
    this.point(ia,ib,knee,side,weight);
    this.point(ib,ic,end,side,weight);
  }
  /** Turns bone i so that its child k lies along `way`, its bend toward `side`. */
  point(i,k,way,side,weight=1) {
    // the bind pose's own frame: along the bone, and the way its joint bends (ahead for legs, behind for arms: kept in bend)
    const o=this.frames ??= new Map(),key=i*1000+k;
    let f=o.get(key);
    if (!f) {
      const z=new Vector3().copy(this.bind[k]).sub(this.bind[i]).normalize(),bend=this.bend?.[this.names[i]] ?? [0,0,1];
      o.set(key,f=facing(new Quaternion(),z,new Vector3(...bend)).invert());
    }
    const q=facing(qb,way,side).multiply(f);
    if (weight<1) q.slerpQuaternions(this.q[i],qa.copy(q),weight);
    this.aim(i,q);
  }
  /** Rests a bone's far end on the ground (or lifts it clear): `height` wanted above y, weight both ways; only up when `lift`. */
  lay(i,k,floor,weight,lift=false) {
    const from=this.p[i],to=va.copy(this.p[k]).sub(from),l=to.length(),want=clamp((floor-from.y)/l,-.97,.97),now=to.y/l;
    if (lift && now>=want) return;
    const flat=Math.hypot(to.x,to.z) || 1e-3,s=Math.sqrt(1-want*want)*l/flat;
    const next=vb.set(to.x*s,want*l,to.z*s);
    qa.setFromUnitVectors(to.normalize(),next.normalize());
    if (weight<1) qa.slerp(qb.identity(),1-weight);
    this.aim(i,qb.multiplyQuaternions(qa,this.q[i]));
  }
}
