import {blobs} from './blobs.js';
import {insideShape} from '../recreation/geometry.js';
import {contains} from '../../data/geography.js';

export function readStacks(tile,site,box) {
  const im=tile.imagery;if (!im) return [];
  const caption=(site.name+' '+site.raw?.industrial+' '+site.raw?.product).toLowerCase();
  const key=/lumber|timber|sawmill|wood yard/.test(caption)?'lumber':/pipe yard|pipe storage|pipe supply/.test(caption)?'pipes':null;
  if (!key) return [];
  const obj=blobs(im,box,1,3,([r,g,b])=>key==='lumber'?(r>110 && r>1.14*b && g>.76*r?1:0):
    (Math.max(r,g,b)-Math.min(r,g,b)<38 && r>98?1:0),{min:8,max:75})
    .filter(p=>p.w>=1.4 && p.w<4.8 && p.l>=4 && p.l<15 && p.l>p.w*2 && p.fill>.64 &&
      insideShape(p.x,p.z,site) && (im.ndvi?.(p.x,p.z) ?? 0)<.22);
  return obj.filter(p=>obj.some(q=>q!==p && Math.hypot(q.x-p.x,q.z-p.z)<11 && Math.abs(q.dx*p.dx+q.dz*p.dz)>.97))
    .map(p=>({...p,key,colour:key==='lumber'?'tan':'grey',confidence:.84}));
}
export function sedimentFence(tile,site) {
  const im=tile.imagery;if (!im?.ndvi) return [];
  const out=[],box=tile.bounds.map((v,i)=>v+(i<2?-12:12));
  // Fabric is staked along the downhill edge where disturbed soil meets intact vegetation.
  for (let i=0,j=site.outer.length-1;i<site.outer.length;j=i++) {
    const a=site.outer[j],b=site.outer[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
    if (l<4) continue;
    const n=Math.ceil(l/12),yaw=Math.atan2(dx,dz);
    for (let k=0;k<n;k++) {
      const x=a[0]+(k+.5)*dx/n,z=a[1]+(k+.5)*dz/n;if (!contains(box,x,z)) continue;
      const p=[x+dz/l*2.5,z-dx/l*2.5],q=[2*x-p[0],2*z-p[1]],inward=insideShape(...p,site)?p:q,outer=inward===p?q:p;
      if (im.ndvi(...outer)>.37 && im.ndvi(...inward)<.17 && tile.rawHeight(...inward)-tile.rawHeight(...outer)>.23)
        out.push({key:'siltFence',x,z,l:l/n,yaw,colour:'dark',confidence:.80});
    }
  }
  return out;
}
