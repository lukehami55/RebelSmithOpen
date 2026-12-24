// What is over a place, for smoke: a ceiling or a bridge deck, how far it reaches each way, and from what height up the sun is seen.
// Asked by the puff, answered from cells of a few metres; a cell is looked at once and again when it has grown old.
const CELL=4,KEEP=25,OPEN=1e6,STEPS=[1.6,4,8,15,26];

/** ray(x,y,z,dx,dy,dz,max) -> metres to what is there or null. sun(): {x,y,z,dark}. */
export function createOverhead(ray,sun) {
  const cells=new Map(),rough=[];
  let clock=0,left=3;
  // Along a ramp it is felt for from as high over the floor as where it was found.
  const up=(c,x,z)=>{const t=ray(x,c.y+c.gx*(x-c.x)+c.gz*(z-c.z),z,0,1,0,c.roof-c.y+1.2);return t!==null && t>c.roof-c.y-1.4?t:0;};
  function look(x,y,z) {
    const c={x,y:y+.25,z,t:clock,roof:OPEN,edge:new Float32Array(8).fill(3),out:0,gx:0,gz:0,sun:-OPEN},t=ray(x,c.y,z,0,1,0,26),s=sun();
    if (t!==null && t<=.3) c.beam=true;
    if (t!==null && t>.3) {
      c.roof=Math.fround(c.y+t); // as the puffs keep it (particles.js), who ask whether it is still the same
      // A beam, a sill or an arm is no ceiling: most ways round it must go on.
      const d=[0,1,2,3].map(k=>{const a=k*Math.PI/2;return up(c,x+Math.cos(a)*STEPS[0],z+Math.sin(a)*STEPS[0]);}),on=d.filter(t=>t>0).length;
      // A ramp's deck slopes: the ceiling is followed, not a level at one height.
      const slope=(a,b)=>a>0 && b>0 && Math.abs(a+b-2*t)<.12?Math.max(-.15,Math.min(.15,(a-b)/2/STEPS[0])):0;
      if (on<3) {c.roof=OPEN;c.beam=true;} else {c.gx=slope(d[0],d[2]);c.gz=slope(d[1],d[3]);c.felt=false;rough.push({c,k:0,ends:0});if (!s.dark) c.sun=c.roof;}
    }
    if (!s.dark && s.y>.03 && c.roof===OPEN) for (const h of [1.2,7,14,24,40]) {
      if (ray(x,y+h,z,s.x,s.y,s.z,90)===null) break;
      c.sun=y+h+(h<20?3.5:8);
      if (h===40) c.sun=OPEN;
    }
    return c;
  }
  const beside=(x,y,z,roofed=false)=>{
    let best=null,near=100;
    for (const c of cells.values()) {const d=(c.x-x)**2+(c.z-z)**2;if (d<near && clock-c.t<=KEEP && y>c.y-3 && y<c.roof && !(roofed && c.roof===OPEN)) {near=d;best=c;}}
    return best && (best.roof!==OPEN || best.sun!==-OPEN)?best:null;
  };
  return {
    /** sure: no guess from the place next to it; undefined where nobody has looked yet. */
    at(x,y,z,sure=false) {
      const key=`${Math.floor(x/CELL)},${Math.floor(y/3)},${Math.floor(z/CELL)}`;
      let c=cells.get(key);
      if (!c || clock-c.t>KEEP) {
        // Not many in one frame: what is not known yet is as the nearest place that is (a blast throws all it has at once).
        if (left<=0) return c ?? (sure?undefined:beside(x,y,z));
        left--;
        cells.set(key,c=look(x,y,z));
      }
      // Under a beam or beside a column the ceiling is that of the place next to it, if it has one.
      if (c.beam) {const n=beside(x,y,z,true);if (n) return n;}
      // Open sky beside a ceiling: what hangs there is behind the ceiling's edge for whoever stands under it.
      if (c.roof===OPEN && !c.rim && c.tried!==cells.size) {c.tried=cells.size;c.rim=beside(x,y,z,true)!==null;}
      return c.roof===OPEN && c.sun===-OPEN && !c.rim?null:c;
    },
    /** Once a frame: feels its way along the ceilings found, a few rays at a time. Until one is felt (felt) nobody knows where it ends. */
    update(dt) {
      clock+=dt;left=3;
      for (let n=0;n<4 && rough.length;n++) {
        const o=rough[0],{c}=o,dir=o.k%8,step=Math.floor(o.k/8);
        if (step>=STEPS.length || o.ends===255) {c.felt=true;rough.shift();continue;}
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
