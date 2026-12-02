import {insidePolygon} from './geography.js';

// One tiled vector cell is roughly a metre at the reference zoom. A small
// fit adjustment can absorb that digitization without changing the outline.
const offsets=[[0,0],[-.25,0],[.25,0],[0,-.25],[0,.25],[-.5,0],[.5,0],[-.25,-.25],[-.25,.25],[.25,-.25],[.25,.25],
  [-.5,-.25],[-.5,.25],[.5,-.25],[.5,.25]];
const dimensions=[1,.99,.98,.97];
const boundarySamples=[-1,-.75,-.5,-.25,0,.25,.5,.75,1];

const templates={
  tennis:{length:23.77,width:10.97,maxLength:43,maxWidth:22,net:1.01},
  pickleball:{length:13.41,width:6.10,maxLength:25,maxWidth:14,net:.89},
  basketball:{length:28.65,width:15.24,maxLength:41,maxWidth:23},
};

function envelope(ring) {
  let best;
  for (let k=0;k<ring.length;k++) {
    const [x,z]=ring[k],next=ring[(k+1)%ring.length];
    const dx=next[0]-x,dz=next[1]-z, magnitude=Math.hypot(dx,dz);
    if (magnitude<.8) continue;
    const along=[dx/magnitude,dz/magnitude], across=[-along[1],along[0]];
    let w=Infinity,n=Infinity,e=-Infinity,s=-Infinity;
    for (const p of ring) {
      const a=p[0]*along[0]+p[1]*along[1], b=p[0]*across[0]+p[1]*across[1];
      w=Math.min(w,a);e=Math.max(e,a);n=Math.min(n,b);s=Math.max(s,b);
    }
    const l=e-w,r=s-n,area=l*r;
    if (best && best.area<=area+0.01) continue;
    const a=(w+e)*.5,b=(n+s)*.5;
    best={center:[a*along[0]+b*across[0],a*along[1]+b*across[1]],axis:l>=r?along:across,
      length:Math.max(l,r),width:Math.min(l,r),area};
  }
  return best;
}

export function courtPoint({center,axis},u,v) {
  return [center[0]+axis[0]*u-axis[1]*v,center[1]+axis[1]*u+axis[0]*v];
}

export function compileCourtPlans(features) {
  const records=[];
  for (const feature of features) {
    const {outer,holes}=feature;
    const sport=typeof feature.sport==='string' && feature.sport.trim().toLowerCase();
    const template=Object.hasOwn(templates,sport) && templates[sport];
    if (!template || outer.length<4 || outer.length>64 || holes.length) continue;
    const frame=envelope(outer);
    if (!frame) continue;
    const area=Math.abs(outer.reduce((sum,[x,z],i)=>{
      const [a,b]=outer[(i+1)%outer.length];
      return sum+x*b-a*z;
    },0))*.5;
    const shortPlay=sport==='basketball' && frame.length<29.1;
    const length=shortPlay ? 25.6 : template.length;
    const width=template.width;
    if (frame.length<length-.26 || frame.width<width-.24 || frame.length>template.maxLength ||
        frame.width>template.maxWidth || area<frame.area*.84) continue;
    const nominalLength=Math.min(length*.5,frame.length*.5-.035);
    const nominalWidth=Math.min(width*.5,frame.width*.5-.035);
    let fit;
    for (const scale of dimensions) {
      const candidate=offsets.find(([u,v])=>[-1,1].every(end=>boundarySamples.every(t=>
        insidePolygon(...courtPoint(frame,u+end*nominalLength*scale,v+t*nominalWidth*scale),feature) &&
        insidePolygon(...courtPoint(frame,u+t*nominalLength*scale,v+end*nominalWidth*scale),feature))));
      if (!candidate) continue;
      fit={center:courtPoint(frame,...candidate),halfLength:nominalLength*scale,halfWidth:nominalWidth*scale};
      break;
    }
    if (!fit) continue;
    records.push({...frame,...fit,id:feature.id,sport,source:feature.source,outline:feature,
      netHeight:template.net,representative:true});
  }
  return records;
}
