import {at,area,inside,lattice,put,recipe,rect,subset,unit,unitAt} from './layout.js';
export function planMinor(o,tile) {
  const r=recipe(o.kind,o.id),item=(name,x,z,yaw,w,l,h,extra={})=>put(r,name,x,z,yaw,{box:[w/2,l/2],h,margin:.65,foot:[w,l],...extra});
  if (o.kind==='allotments' || o.kind==='corral') {
    if (o.kind==='allotments') lattice(subset(o.shape.box,tile.bounds),o.yaw,3.6,6.1,(x,z)=>{
      if (rect(x,z,o.yaw,2.6,4.8).some(p=>!inside(o.shape,...p))) return;
      if (unitAt(tile?.origin,x,z,89)<.034) item('yard.shed',x,z,o.yaw,2.4,3,2.4);
      else item('yard.gardenBed',x,z,o.yaw,2.4,4.4,.46,{sx:1.05,sz:1.58});
    });
    const ring=o.shape.outer;
    for (let i=0;i<ring.length;i++) {
      const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),n=Math.floor(l/3.4);
      for (let j=0;j<n;j++) {const t=(j+.5)/n;if (i===0 && j===0) continue;item('panel',a[0]+dx*t,a[1]+dz*t,Math.atan2(dx,dz),.1,l/n,1.35,{sz:l/n/3.3,sy:.85});}
    }
  } else if (o.kind==='camp') {
    for (const s of o.slots) {
      const {x,z,yaw}=s,rv=o.cls==='caravan_site' || s.bright;
      const pad=area(rect(x,z,yaw,rv?4.2:4,rv?10:6));
      r.flats.push({shape:pad,finish:rv?'gravel':'infield-tan'});
      item(rv?(unitAt(tile?.origin,x,z,2)<.72?'trailer':'motorhome'):'tent',x,z,yaw,rv?2.5:2.9,rv?7.4:3,rv?2.7:1.55,{onPad:true,variant:Math.floor(unitAt(tile?.origin,x,z)*7)});
      item('site.picnicTable',...at(x,z,yaw,3.6,.5),yaw,1.65,1.65,.85);
      item('yard.firePit',...at(x,z,yaw,3.6,3.3),yaw,1,1,.3);
      if (rv) item('hookup',...at(x,z,yaw,-2.5,-2.3),yaw,.35,.26,1);
    }
  } else if (o.slots) {
    for (const s of o.slots) {
      const {x,z,yaw,form}=s;
      if (form==='wrappedRow') {
        const n=Math.min(12,Math.round(s.length/1.38));
        for (let i=0;i<n;i++) item('wrappedBale',...at(x,z,yaw,0,(i-(n-1)/2)*1.38),yaw+Math.PI/2,1.38,1.44,1.41);
        continue;
      }
      const dims={trough:[1.6,1.6,.67],feedBunk:[1,4.2,.86],silage:[6.6,11,1.85],roundBale:[1.42,1.44,1.4],squareStack:[3.1,2.1,2.1],wrappedBale:[1.4,1.4,1.4],tractor:[2.2,3,2.8],wagon:[2.4,5.1,1.84],planter:[5.8,1.8,1.44],panel:[.12,3.3,1.54]}[form];
      if (form==='panel') for (let j=0;j<5;j++) item(form,...at(x,z,yaw,0,j*3.3),yaw,...dims);
      else item(form,x,z,yaw,...dims,{traits:s.paint?{paint:s.paint}:undefined});
    }
  } else if (o.kind==='binFittings') put(r,'binFittings',o.x,o.z,0,{sx:o.r,sy:o.h,sz:o.r,open:true,binRing:o.ring});
  else if (o.kind==='bin') item('grainBin',o.x,o.z,0,o.r*2,o.r*2,7.4,{sx:o.r/2.7,sz:o.r/2.7});
  else {
    const kind={aerodrome_beacon:'beacon',windpump:'windmill',bench:'site.bench',umbrella:'site.umbrella'}[o.kind] ?? o.kind;
    const dimensions={'site.bench':[1.8,.62,.96],'site.umbrella':[.16,.16,2.4],flag:[.15,.15,6.2],duneFence:[1.6,.08,.89],lifeguard:[2.8,3.5,4],mausoleum:[3.8,4.6,3.4],columbarium:[3.3,.94,1.9],beacon:[.4,.4,9],windmill:[2.2,2.6,8.6]}[kind];
    if (dimensions) item(kind,o.x,o.z,o.yaw,...dimensions,{variant:o.variant ?? 0});
  }
  return r;
}
