// What one arm can be busy with while the legs walk on: a phone, a cup, a bag, a pocket. Each is one pose, held against the chest.
import {Quaternion,Vector3} from 'three';

// wrist: from the shoulder, in lengths of a .55 m arm (outward, up, forward). fingers: where the knuckles point; palm: where the palm
// looks; pole: which way the elbow goes; all outward, up, forward. close: how far the hand is shut.
export const ARMS={
  phone:{wrist:[-.1,-.2,.3],fingers:[-.42,.5,.75],palm:[-.25,.72,-.62],pole:[.45,-1,-.1],close:.75},
  call:{wrist:[-.045,.155,.09],fingers:[-.1,.95,-.12],palm:[-1,.05,.05],pole:[.75,-.75,.35],close:.85},
  pocket:{wrist:[-.03,-.47,.03],fingers:[-.06,-.98,.12],palm:[-1,0,-.1],pole:[.8,0,-.7],close:.5},
  bag:{wrist:[.055,-.535,.02],fingers:[.02,-1,.06],palm:[-1,0,.05],pole:[.2,0,-1],close:1.35},
  strap:{wrist:[-.035,-.12,.14],fingers:[-.5,.86,.05],palm:[-.35,-.25,-1],pole:[.55,-1,.1],close:1.3},
  cup:{wrist:[-.03,-.27,.29],fingers:[-.35,.15,.92],palm:[-.93,.1,-.33],pole:[.4,-1,-.15],close:.95},
  foldOver:{wrist:[-.21,-.2,.17],fingers:[-.95,.12,-.2],palm:[-.15,-.1,-1],pole:[.55,-1,.25],close:.45},
  foldUnder:{wrist:[-.2,-.25,.125],fingers:[-.95,.05,-.3],palm:[-.15,.15,-1],pole:[.55,-1,.25],close:.5},
};
const at=new Vector3(),pole=new Vector3(),dir=new Vector3(),palm=new Vector3(),turn=new Quaternion(),q=new Quaternion();
/** Put one arm of a solved figure to it, in the chest's own axes. The turn of the wrist is shared with the forearm. */
export function busyArm(p,side,name) {
  const a=ARMS[name],s=side==='L'?1:-1,i=n=>p.index.get(n+side),up=i('upperarm'),fore=i('forearm'),hand=i('hand'),chest=p.wq[p.index.get('chest')],size=(p.rest[side].lu+p.rest[side].lf)/.55;
  const put=(v,k)=>v.set(k[0]*s,k[1],k[2]).applyQuaternion(chest);
  put(at,a.wrist).multiplyScalar(size).add(p.wp[up]);
  p.handFacing(side,put(dir,a.fingers),put(palm,a.palm),turn);
  p.reach(side,at,put(pole,a.pole),turn);
  // How far the hand is turned about the forearm: two thirds of it is the forearm's to do.
  q.copy(p.wq[fore]).invert().multiply(turn);
  const f=p.rest[side].fore,angle=2*Math.atan2(q.x*f.x+q.y*f.y+q.z*f.z,q.w),t=Math.atan2(Math.sin(angle),Math.cos(angle));
  p.q[fore].multiply(q.setFromAxisAngle(f,t*.62));
  p.wq[fore].multiplyQuaternions(p.wq[up],p.q[fore]);
  p.q[hand].copy(p.wq[fore]).invert().multiply(turn);
  p.curl(side,a.close);p.solve();
}
