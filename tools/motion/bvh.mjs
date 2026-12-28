// Reads a BVH file into world positions and rotations a frame, in metres, facing as recorded. Data only: nothing in the file is run.
import fs from 'node:fs';
import {Quaternion,Vector3} from 'three';
const AX={X:new Vector3(1,0,0),Y:new Vector3(0,1,0),Z:new Vector3(0,0,1)};
export function readBvh(file,unit=.01) {
  const [head,body]=fs.readFileSync(file,'utf8').split('MOTION'),names=[],parent=[],offset=[],channels=[],stack=[];
  let at=-1,end=false;
  for (const line of head.split(/\r?\n/)) {
    const w=line.trim().split(/\s+/);
    if (w[0]==='ROOT' || w[0]==='JOINT') {names.push(w[1]);parent.push(at);at=names.length-1;}
    else if (w[0]==='End') end=true;
    else if (w[0]==='{') stack.push(end?-2:at);
    else if (w[0]==='}') {const t=stack.pop();if (t===-2) end=false;else at=parent[t];}
    else if (w[0]==='OFFSET' && !end) offset[at]=new Vector3(+w[1],+w[2],+w[3]).multiplyScalar(unit);
    else if (w[0]==='CHANNELS') channels[at]=w.slice(2);
  }
  const lines=body.trim().split(/\r?\n/),frames=lines.slice(2),rate=1/parseFloat(lines[1].split(':')[1]);
  return {names,parent,offset,rate,count:frames.length,index:Object.fromEntries(names.map((n,i)=>[n,i])),
    /** {p:[Vector3], q:[Quaternion]} in the world, joint by joint. */
    frame(f) {
      const v=frames[f].trim().split(/\s+/),p=[],q=[],r=new Quaternion();let k=0;
      for (let j=0;j<names.length;j++) {
        const lp=offset[j].clone(),lq=new Quaternion();
        for (const c of channels[j]) {const x=+v[k++];if (c.endsWith('position')) lp[c[0].toLowerCase()]=x*unit;else lq.multiply(r.setFromAxisAngle(AX[c[0]],x*Math.PI/180));}
        const a=parent[j];
        if (a<0) {p.push(lp);q.push(lq);} else {q.push(q[a].clone().multiply(lq));p.push(lp.applyQuaternion(q[a]).add(p[a]));}
      }
      return {p,q};
    }};
}
