import {area,at,clamp,put,recipe,rect,unit} from './layout.js';
export function planShore(o,options={}) {
  const r=recipe(o.kind,o.id);
  if (o.kind==='jetty') {
    const height=options.height ?? o.height;
    for (const q of o.strips) {
      const crest=clamp(options.crest ?? q.width*.33,.6,q.width*.85),rock=options.rock ?? 1;
      const wing=(q.width-crest)/2,common={sy:height,sz:q.length*1.015,waterBase:true,h:height,tint:options.tint ?? (o.wetStone?[.48,.52,.49]:[.94,.97,1])};
      put(r,'rubble',q.x,q.z,q.yaw,{...common,sx:crest,box:[crest/2,q.length/2]});
      for (const sign of [-1,1]) put(r,rock<.9?'armourFine':'armour',...at(q.x,q.z,q.yaw,sign*(crest+wing)/2,0),q.yaw+(sign<0?Math.PI:0),{...common,sx:wing,box:[wing/2,q.length/2]});
      if (options.cap ?? o.cap) put(r,'cap',q.x,q.z,q.yaw,{sx:crest,sy:.25,sz:q.length,waterBase:true,dy:height-.07,open:true});
    }
    if (o.light) put(r,'jettyLight',o.light.x,o.light.z,0,{waterBase:true,dy:height,r:.20,h:2.5});
    return r;
  }
  const {x,z,yaw}=o,l=o.length,w=options.width ?? o.width,slope=options.slope ?? o.slope,lanes=options.lanes ?? Math.max(1,Math.round(w/4.4));
  const center=at(x,z,yaw,0,-l*.16);
  r.ramp={x,z,yaw,l,w,slope,lanes};
  r.flats.push({shape:area(rect(...center,yaw,w,l)),finish:'concrete',ramp:true});
  const side=w/2+1.35;
  if (!o.existingDock) r.dock={id:'launch-'+o.id,points:[at(x,z,yaw,side,-4),at(x,z,yaw,side,l*.41)],width:1.35,floating:true};
  for (const s of [-1,1]) put(r,'bollard',...at(x,z,yaw,s*(w/2+.35),-l*.53),yaw,{r:.14,h:.75});
  put(r,'launchSign',...at(x,z,yaw,-side,-l*.49),yaw+Math.PI,{box:[.36,.09],h:1.8});
  return r;
}
