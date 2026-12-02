import {Color} from '../vendor/three.module.js';
import {planBridgeFrame} from '../vendor/roamwright/bridge-frame.js';
import {sections as trackSections} from '../vendor/tokyo/track-sections.js';
import {contains,extent,overlaps,surfaceHeight} from './geography.js';
import {groundContact} from './ground-pavement.js';
import {MeshBuffer} from './mesh.js';

const asphalt=new Color('#5b5e58'), deck=new Color('#99948a'), pier=new Color('#89867f');
const rails=new Color('#787c79'), caps=new Color('#aaaca2');
const ballast=new Color('#655f56'), steel=new Color('#8d8d84'), ties=new Color('#54483c');

function block(buffer,at,u,v,l,r,bottom,top,tint) {
  const a=at(u,l,bottom),b=at(v,l,bottom),c=at(v,r,bottom),d=at(u,r,bottom);
  const e=at(u,l,top),f=at(v,l,top),g=at(v,r,top),h=at(u,r,top);
  buffer.quad(e,f,g,h,tint);
  buffer.quad(a,b,f,e,tint);buffer.quad(b,c,g,f,tint);
  buffer.quad(c,d,h,g,tint);buffer.quad(d,a,e,h,tint);
}

export function buildBridgeSpans(roads,terrain,material) {
  const buffer=new MeshBuffer(), built=new Set(), records=[];
  const ground=(x,z)=>surfaceHeight(terrain,x,z);
  for (const road of roads) {
    if (!road.bridge || terrain.missing) continue;
    const a=road.stations[0],b=road.stations.at(-1);
    if (!contains(terrain.bounds,...a) || !contains(terrain.bounds,...b)) continue;
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]), width=road.width*.5;
    if (length<7 || length>180 || width<.75) continue;
    const center=a.map((value,i)=>(value+b[i])*.5);
    const frame=planBridgeFrame([a,center,b],1,length,width,ground,{tangentSpan:1,lift:.13});
    const {x,z,dx,dz,px,pz}=frame;
    if (road.stations.some(([u,v])=>Math.abs((u-x)*px+(v-z)*pz)>.55)) continue;
    const start=ground(...a)+.13,end=ground(...b)+.13;
    const midpoint=ground(...center);
    if (Math.abs(end-start)>length*.12 || (start+end)*.5-midpoint<1.35) continue;
    const world=(s,t)=>[x+dx*s+px*t,z+dz*s+pz*t];
    const level=s=>frame.y-(frame.y-start)*(1-(s/length+.5))-(frame.y-end)*(s/length+.5);
    const at=(s,t,h)=>{
      const [u,v]=world(s,t);
      return [u,level(s)+h,v];
    };
    const half=length*.5, shell=width+.16;
    block(buffer,at,-half,half,-shell,shell,-.54,-.07,deck);
    buffer.quad(at(-half,-width,0),at(half,-width,0),at(half,width,0),at(-half,width,0),asphalt);
    for (const side of [-1,1]) {
      const edge=side*(width+.03);
      block(buffer,at,-half,half,edge-.083,edge+.083,-.07,.16,deck);
      for (let s=-half+1;s<half-.5;s+=2.4) block(buffer,at,s,s+.084,edge-.041,edge+.041,.16,1.03,rails);
      for (const h of [.61,1.02]) block(buffer,at,-half,half,edge-.038,edge+.038,h-.055,h,caps);
    }
    const bays=Math.max(1,Math.round(length/18));
    for (let k=1;k<bays;k++) {
      const s=-half+k*length/bays,[u,v]=world(s,0);
      const drop=ground(u,v)-level(s);
      if (drop>-.8) continue;
      block(buffer,at,s-.42,s+.42,-width*.50,width*.50,drop-.15,-.5,pier);
      block(buffer,at,s-.64,s+.64,-width*.78,width*.78,-.75,-.53,deck);
    }
    built.add(road.id);
    records.push({id:road.id,kind:'fitted bridge',source:road.source,point:center,span:length,representative:true});
  }
  const mesh=buffer.mesh(material);
  if (mesh) mesh.castShadow=mesh.receiveShadow=true;
  return {mesh,built,records};
}

export function buildRailTracks(tracks,terrain,material) {
  const buffer=new MeshBuffer(), records=[];
  const ground=(x,z)=>surfaceHeight(terrain,x,z);
  const bed=groundContact(terrain,buffer,ballast), running=groundContact(terrain,buffer,steel);
  const sleeper=groundContact(terrain,buffer,ties);
  for (const track of tracks) {
    if (!overlaps(track.box,terrain.bounds,3) || track.points.length<2) continue;
    const flat=track.points.flatMap(([x,z])=>[x,ground(x,z),z]);
    const samples=trackSections(flat,ground);
    const pole=(section,t,h)=>[section.p[0]+section.n[0]*t,section.p[2]+section.n[2]*t,h,0];
    const rail=(a,b,x,y,h)=>[pole(a,x,h),pole(b,x,h),pole(b,y,h),pole(a,y,h)];
    const start=buffer.positions.length;
    const half=track.gauge*.5;
    for (let i=1;i<samples.length;i++) {
      const a=samples[i-1],b=samples[i],length=b.s-a.s;
      const box=extent([[a.p[0],a.p[2]],[b.p[0],b.p[2]]]);
      if (length<.02 || !overlaps(box,terrain.bounds,2)) continue;
      bed(rail(a,b,-1.63,1.63,.08));
      for (const t of [-half,half]) running(rail(a,b,t-.038,t+.038,.226));
      // The track station drives ties across chunk boundaries.
      for (let s=Math.ceil(a.s/.66)*.66;s+.20<=b.s+.20;s+=.66) {
        if (s>=b.s-.003) break;
        const [left,right]=[-1.19,1.19].map(t=>pole(a,t,.15).map((value,j)=>value+(pole(b,t,.15)[j]-value)*(s-a.s)/length));
        const advance=[a.t[0]*.12,a.t[2]*.12];
        sleeper([left,right,[right[0]+advance[0],right[1]+advance[1],.15,0],[left[0]+advance[0],left[1]+advance[1],.15,0]]);
      }
    }
    if (buffer.positions.length>start) records.push({id:track.id,kind:'rail track',source:track.source,representative:!track.gaugeMapped});
  }
  const mesh=buffer.mesh(material);
  if (mesh) mesh.receiveShadow=true;
  return {mesh,records};
}
