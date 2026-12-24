// What is over a place, for smoke: a ceiling or a bridge deck, how far it reaches each way, and from what height up the sun is seen.
// Asked by the puff, answered from cells of a few metres; a cell is looked at once and again when it has grown old.
const CELL=4,KEEP=25,OPEN=1e6,STEPS=[1.6,4,8,15,26];

/** ray(x,y,z,dx,dy,dz,max) -> metres to what is there or null. sun(): {x,y,z,dark}. */
export function createOverhead(ray,sun) {
  const cells=new Map(),rough=[];
  let clock=0,left=3;
  const up=(c,x,z)=>{const t=ray(x,c.y,z,0,1,0,c.roof-c.y+1.2);return t!==null && t>c.roof-c.y-1.4;};
  function look(x,y,z) {
    const c={x,y:y+.25,z,t:clock,roof:OPEN,edge:new Float32Array(8).fill(3),out:0,sun:-OPEN},t=ray(x,c.y,z,0,1,0,26),s=sun();
    if (t!==null && t>.3) {
      c.roof=c.y+t;
      // A beam, a sill or an arm is no ceiling: most ways round it must go on.
      let on=0;
      for (let k=0;k<4;k++) {const a=k*Math.PI/2;if (up(c,x+Math.cos(a)*STEPS[0],z+Math.sin(a)*STEPS[0])) on++;}
      if (on<3) c.roof=OPEN;else {rough.push({c,k:0,ends:0});if (!s.dark) c.sun=c.roof;}
    }
    if (!s.dark && s.y>.03 && c.roof===OPEN) for (const h of [1.2,7,14,24,40]) {
      if (ray(x,y+h,z,s.x,s.y,s.z,90)===null) break;
      c.sun=y+h+(h<20?3.5:8);
      if (h===40) c.sun=OPEN;
    }
    return c;
  }
  return {
    at(x,y,z) {
      const key=`${Math.floor(x/CELL)},${Math.floor(y/3)},${Math.floor(z/CELL)}`;
      let c=cells.get(key);
      if (!c || clock-c.t>KEEP) {
        // Not many in one frame: what is not known yet is open sky.
        if (left<=0) return c ?? null;
        left--;
        cells.set(key,c=look(x,y,z));
      }
      return c.roof===OPEN && c.sun===-OPEN?null:c;
    },
    /** Once a frame: feels its way along the ceilings found, a ray or two at a time. */
    update(dt) {
      clock+=dt;left=3;
      for (let n=0;n<2 && rough.length;n++) {
        const o=rough[0],{c}=o,dir=o.k%8,step=Math.floor(o.k/8);
        if (step>=STEPS.length || o.ends===255) {rough.shift();continue;}
        o.k++;
        if (o.ends&1<<dir) continue;
        const a=dir*Math.PI/4,d=STEPS[step];
        if (up(c,c.x+Math.cos(a)*d,c.z+Math.sin(a)*d)) c.edge[dir]=STEPS[step+1] ?? 60;
        else {c.edge[dir]=d;o.ends|=1<<dir;}
        let best=0;
        for (let k=1;k<8;k++) if (c.edge[k]<c.edge[best]) best=k;
        c.out=best*Math.PI/4;
      }
      if (cells.size>400) for (const [k,c] of cells) if (clock-c.t>KEEP) cells.delete(k);
    },
    clear() {cells.clear();rough.length=0;},
  };
}
