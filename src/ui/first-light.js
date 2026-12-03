// First light: the outline of the place itself, seen from just above where one will stand. Far hills
// come first, then rooftops and trees as each piece of ground is finished, while the sun climbs with
// the progress. The same camera then opens on the real world, so every line is already where it belongs.
import {FORM_SIZE} from '../gen/vegetation/species.js';

const N=380,EDGE=[85,130,190,280,420,650,1100,2200,4200],LAYERS=EDGE.length+1,STEPS=40,TILE=256,FRAME=48,PITCH=-.105;
// Near is dark, far is lit by the sky: each layer a step further into the haze.
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t)),rgb=c=>`rgb(${c})`;
const LAND=Array.from({length:LAYERS},(_,k)=>{const t=Math.pow(k/(LAYERS-1),1.25),c=mix([13,21,13],[46,86,34],t);return {fill:rgb(c),foot:rgb(mix(c,[8,12,9],.6)),rim:rgb(mix(c,[160,215,120],.2))};});
export function createFirstLight(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  const real=Array.from({length:LAYERS},()=>new Float32Array(N)),land=Array.from({length:LAYERS},()=>new Float32Array(N)),shown=Array.from({length:LAYERS},()=>new Float32Array(N));
  let w=0,h=0,eye=null,ray=0,patches=-1,seen=new Set(),last=0,rise=0,night=0,tan=.577,moving=true,sky=null;
  const there=new Float32Array(LAYERS);
  const layerOf=d=>{let k=0;while (k<EDGE.length && d>EDGE[k]) k++;return k;};
  function size() {
    const nw=Math.round(innerWidth),nh=Math.round(innerHeight);
    if (nw===w && nh===h) return;
    w=canvas.width=nw;h=canvas.height=nh;sky=null;moving=true;
    if (eye) place(eye.start);
  }
  /** Where the picture is taken from; everything is measured again when it moves. */
  function place(start) {
    const s=Math.sin(start.yaw),k=Math.cos(start.yaw),back=start.back ?? 52,up=start.up ?? 27;
    eye={start,x:start.x-s*back,z:start.z-k*back,y:start.y+up,s,k,cp:Math.cos(PITCH),sp:Math.sin(PITCH),ax:tan*w/h,ay:tan};
    for (const a of [...real,...land]) a.fill(-3);
    seen=new Set();ray=0;patches=-1;moving=true;
  }
  // Column and height on the picture (-1..1, up) of a point; false behind.
  const out={u:0,v:0,d:0};
  function project(x,y,z) {
    const dx=x-eye.x,dy=y-eye.y,dz=z-eye.z,f=dx*eye.s+dz*eye.k,r=-dx*eye.k+dz*eye.s,d=f*eye.cp+dy*eye.sp,v=dy*eye.cp-f*eye.sp;
    if (d<6) return false;
    out.u=(r/d/eye.ax*.5+.5)*(N-1);out.v=v/d/eye.ay;out.d=f;
    return true;
  }
  function add(tile) {
    for (const q of tile.colliders ?? []) {
      if (q.kind!=='building' || q.type!=='prism' || q.ring.length>60) continue;
      let a=1e9,b=-1e9,v=-3,d=0,n=0;
      for (const [x,z] of q.ring) if (project(x,q.y1,z)) {a=Math.min(a,out.u);b=Math.max(b,out.u);v=Math.max(v,out.v);d+=out.d;n++;}
      if (!n || b<0 || a>N-1) continue;
      const row=real[layerOf(d/n)];
      for (let i=Math.max(0,Math.round(a));i<=Math.min(N-1,Math.round(b));i++) row[i]=Math.max(row[i],v);
    }
    for (const p of tile.instances ?? []) {
      if (!p.kind.startsWith('veg:') || /shrub|bush|hedge|flower/.test(p.kind)) continue;
      const form=FORM_SIZE[p.kind.slice(4)] ?? [9,3];
      for (let i=0;i<p.count;i++) {
        const o=i*12,tall=form[0]*p.data[o+5],wide=form[1]*(p.data[o+4]+p.data[o+6])/2;
        if (!project(p.data[o],p.data[o+1]+tall,p.data[o+2]) || out.u<-8 || out.u>N+8) continue;
        const half=wide/out.d/eye.ax*.5*N,row=real[layerOf(out.d)],drop=tall*.45/out.d/eye.ay,u=out.u,v=out.v;
        for (let k=Math.max(0,Math.ceil(u-half));k<=Math.min(N-1,u+half);k++) {const t=(k-u)/Math.max(half,.5);row[k]=Math.max(row[k],v-drop*t*t);}
      }
    }
    moving=true;
  }
  function sweep(horizon,budget) {
    for (let n=0;n<budget && ray<N;n++,ray++) {
      const r=((ray/(N-1))*2-1)*eye.ax,l=Math.hypot(1,r),s=(eye.s-r*eye.k)/l,k=(eye.k+r*eye.s)/l;
      for (const row of land) row[ray]=-3;
      for (let i=0;i<STEPS;i++) {
        const d=40*Math.pow(1.153,i),y=horizon.heightAt(eye.x+s*d,eye.z+k*d);
        if (y===null || !project(eye.x+s*d,y,eye.z+k*d)) continue;
        const row=land[layerOf(out.d)];
        row[ray]=Math.max(row[ray],out.v);
      }
      moving=true;
    }
  }
  function paint(dt) {
    const flat=(.5+Math.tan(PITCH)/tan*.5)*h; // where level ground meets the sky
    if (!sky) {
      sky=c.createLinearGradient(0,0,0,h);
      const q=flat/h;
      sky.addColorStop(0,'#0b0c0e');sky.addColorStop(q*.45,'#0d130f');sky.addColorStop(q*.86,night>.5?'#132418':'#1b3417');sky.addColorStop(q,night>.5?'#1f3a22':'#34631f');sky.addColorStop(Math.min(1,q+.16),'#0b110c');
    }
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    const x=w*.68,r=Math.min(w,h)*.082,column=Math.round(.68*(N-1));
    // It clears whatever stands highest where it rises.
    let crest=flat;
    for (let k=0;k<LAYERS;k++) for (let i=column-14;i<=column+14;i+=2) crest=Math.min(crest,flat+((.5-shown[k][i]*.5)*h-flat)*there[k]);
    const y=flat+r*.9-(r*2.7+flat-crest)*rise;
    const halo=c.createRadialGradient(x,y,r*.6,x,y,r*(5+rise*3)),a=.08+.26*rise;
    halo.addColorStop(0,`rgba(170,255,90,${a})`);halo.addColorStop(.35,`rgba(118,255,3,${a*.42})`);halo.addColorStop(1,'rgba(118,255,3,0)');
    c.fillStyle=halo;c.fillRect(0,0,w,h);
    c.fillStyle=night>.5?'#e9f1ea':'#d9ff9a';c.beginPath();c.arc(x,y,r,0,7);c.fill();
    // The flat of the land, until its shape is known.
    const plain=c.createLinearGradient(0,flat,0,h);
    plain.addColorStop(0,LAND[LAYERS-1].fill);plain.addColorStop(.06,LAND[LAYERS-4].fill);plain.addColorStop(.3,LAND[2].fill);plain.addColorStop(1,LAND[0].foot);
    c.fillStyle=plain;c.fillRect(0,flat,w,h-flat);
    moving=false;
    for (let k=LAYERS-1;k>=0;k--) {
      const row=shown[k],p=new Path2D(),rest=2*(.5-flat/h)-.02-.5*Math.pow(1-k/LAYERS,2.2);
      let any=0,top=h,near=-3;
      // Where nothing is known yet the nearest known height stands in.
      for (let i=0;i<N && near<-2.5;i++) near=Math.max(real[k][i],land[k][i]);
      for (let i=0;i<N;i++) {
        const want=Math.max(real[k][i],land[k][i]),to=want>-2.5?want:near>-2.5?near:rest;
        if (want>-2.5) {any++;near=want;}
        row[i]+=(to-row[i])*Math.min(1,dt*2.6);
        if (Math.abs(to-row[i])>.0012) moving=true;
        const px=i/(N-1)*w,py=(.5-row[i]*.5)*h;
        top=Math.min(top,py);
        if (i) p.lineTo(px,py);else p.moveTo(px,py);
      }
      // A layer comes out of the haze once there is something in it.
      const seen=any>N*.2?1:0;
      there[k]+=(seen-there[k])*Math.min(1,dt*1.6);
      if (Math.abs(seen-there[k])>.01) moving=true;
      if (there[k]<.01) continue;
      c.globalAlpha=there[k];
      c.strokeStyle=LAND[k].rim;c.lineWidth=2;c.stroke(p);
      p.lineTo(w,h);p.lineTo(0,h);p.closePath();
      const fill=c.createLinearGradient(0,top,0,top+h*.3);
      fill.addColorStop(0,LAND[k].fill);fill.addColorStop(1,LAND[k].foot);
      c.fillStyle=fill;c.fill(p);
      c.globalAlpha=1;
    }
  }
  return {
    begin(o) {
      night=o.night;tan=Math.tan(o.fov*Math.PI/360);
      size();
      for (const a of shown) a.fill(-1.2);
      there.fill(0);
      eye=null;rise=0;last=0;sky=null;
      canvas.style.opacity=1;
    },
    /** start: where the player will stand {x,y,z,yaw}, once known. */
    draw(now,dt,{world,horizon,start,fraction}) {
      size();
      if (!eye) {const y=horizon.heightAt(0,0);place(start ?? {x:0,y:y ?? 0,z:0,yaw:0,loose:true});eye.loose=!start;eye.guess=y===null;}
      else if (start && eye.loose) {place(start);eye.loose=false;}
      else if (eye.guess && eye.loose) {const y=horizon.heightAt(0,0);if (y!==null) {place({x:0,y,z:0,yaw:0});eye.loose=true;}}
      if (patches!==horizon.patches.size && ray>=N || patches<0) {patches=horizon.patches.size;ray=0;}
      sweep(horizon,7);
      for (const [key,tile] of world.tiles) if (!seen.has(key)) {seen.add(key);add(tile);break;}
      if (now-last<FRAME) return;
      const step=Math.min(.2,(now-last)/1000 || .05);
      last=now;
      const before=rise;
      rise+=(Math.min(1,fraction)-rise)*Math.min(1,step*1.4);
      if (moving || Math.abs(rise-before)>.0004) paint(step);
    },
    /** The camera the picture was drawn with. */
    get pose() {return eye && !eye.loose?{x:eye.x,y:eye.y,z:eye.z,yaw:eye.start.yaw,pitch:PITCH}:null;},
    end() {seen.clear();c.clearRect(0,0,1,1);},
  };
}
