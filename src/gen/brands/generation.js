import {recipeById} from './catalogue.js';

// Only nominate earlier finishes for a detached, appropriately sized pad.
// Construction dates are weak evidence after a refit. A measured or mapped
// flat roof wins even when the original building predates a redesign.
const earlier={
  mcdonalds:{roof:'mansard',tint:'#a8342a',wall:['brick','#945945'],entry:'plain',trim:'#f2b51f',stripes:null,visor:null},
  wendys:{roof:'mansard',tint:'#9b302b',wall:['brick','#875540'],entry:'plain',trim:'#ece2ce'},
  burgerking:{roof:'mansard',tint:'#93412c',wall:['brick','#986545'],entry:'plain',trim:'#edb253'},
  tacobell:{roof:'mansard',tint:'#af6042',wall:['stucco','#e3cfa9'],entry:'plain',trim:'#995638'},
};
const modern={
  culvers:{roof:'parapet',entry:'tower',accent:'#17549a',trim:'#234773',wall:['brick','#a58368'],awning:'#255b9b',stripes:['#215397'],tint:null},
  pizzahut:{roof:'parapet',entry:'awning',awning:'#aa212b',trim:'#352e2b',wall:['panel','#655852'],tint:null},
};

export function generation(p,r,slopes) {
  if (!earlier[r.id] && !modern[r.id]) return '';
  const flat=slopes!==null?p.obs.flat || slopes<.08:p.b?.roofShape==='flat';
  const pitched=slopes!==null?!flat && slopes>.18:/^(mansard|hip|hipped)$/.test(p.b?.roofShape);
  const tint=p.tint,year=p.f.year,compact=p.f.area<620 && p.f.wid>=9 && p.f.len<42;
  // A coloured perimeter around a different centre supports a skirt.
  // Uniform paint alone says nothing about slope.
  const rim=tint?.rim && tint.hue===(r.id==='culvers'?4:0);
  if (earlier[r.id]) {
    if (flat || !compact) return '';
    return rim || pitched && (!year || year<2008) || slopes===null && year && year<2000 && !tint?.clear?'earlier':'';
  }
  // The raised crown and narrow hipped apron on compact dine-in pads
  // often cover less area than the shadow beside them.
  if (r.id==='pizzahut' && !flat && compact && !p.b?.roofShape && tint?.redSkirt &&
      p.f.len/p.f.wid<3 && (!year || year<2010)) return 'classic';
  // Small dine-in restaurants can still have the original red roof.
  const smallUnit=r.id==='pizzahut' && p.f.area<220 && !(tint?.hue===0 && tint.share>.15);
  if (r.id==='pizzahut' && tint?.clear && !pitched && !rim && tint.hue!==0) return 'modern';
  if (flat || !pitched && !rim && (year>=2010 || smallUnit ||
      tint?.clear && tint.share<.02)) return 'modern';
  return '';
}

export function frontRecipe(p) {
  const r=recipeById(p.brand);
  const variant=p.finish?.generation;
  if (!variant || variant==='classic' || !r) return r;
  return {...r,...(variant==='earlier'?earlier:modern)[r.id]};
}
