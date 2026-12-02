// Invented, generic shop names and flat lettering. No real brands; a mapped name is plain text.
import {polygon} from './mesh.js';
import {layoutText} from './glyphs.js';
import {pick} from '../../core/rng.js';

const PLACE=['NORTH','LAKE','PARK','OAK','VALLEY','CORNER','RIVER','MAIN STREET','HILL','UNION','MAPLE','CEDAR','CENTRAL','CROSSROADS','HARBOR','PRAIRIE','SUMMIT','GARDEN','MIDTOWN','WESTSIDE'];
const SHOP=['NAILS','DENTAL','PIZZA','HAIR STUDIO','CLEANERS','TAX SERVICE','CAFE','PET SUPPLY','OPTICAL','CHIROPRACTIC','FITNESS','BAKERY','LIQUORS','BARBER','TACOS','PHARMACY','YOGA','INSURANCE','MARTIAL ARTS','TEA HOUSE','NOODLES','WIRELESS','TAILOR','FLORIST','VAPE','SMOOTHIES'];
const BIG=['HOME GOODS','MARKET','FOODS','SPORTING GOODS','HARDWARE','OUTFITTERS','FURNITURE','ELECTRONICS','CRAFTS','DISCOUNT'];
const FOOD=['GRILL','BURGERS','KITCHEN','DINER','CHICKEN','COFFEE','BBQ','TAQUERIA','PANCAKES','SANDWICHES'];
const CO=['SUPPLY','LOGISTICS','FABRICATION','PLUMBING','MACHINE','DISTRIBUTION','ELECTRIC','STORAGE','AUTO BODY','FREIGHT'];

export function signName(random,kind,mapped='') {
  const clean=mapped.toUpperCase().replace(/[^A-Z0-9&'\-.+/#! ]/g,'').trim();
  if (clean && clean.length<26) return clean;
  if (kind==='shop') return random()<.45?pick(random,SHOP):`${pick(random,PLACE)} ${pick(random,SHOP)}`;
  if (kind==='big') return `${pick(random,PLACE)} ${pick(random,BIG)}`;
  if (kind==='food') return `${pick(random,PLACE)} ${pick(random,FOOD)}`;
  if (kind==='office') return `${pick(random,PLACE)} ${pick(random,['PLAZA','CENTER','COURT','PLACE'])}`;
  return `${pick(random,PLACE)} ${pick(random,CO)}`;
}

/** Centred lettering on a face: F(s,y,o), cap height h, at most maxW wide. Returns its width. */
export function lettering(sink,F,s,y,h,text,colour,maxW,o=.06) {
  const t=layoutText(text);
  const k=Math.min(h,maxW/Math.max(.1,t.width));
  if (k<.12) return 0;
  const b=sink.buf('bldgSign','all',false),x0=s-t.width*k/2,yy=y+(h-k)/2;
  for (const q of t.quads) polygon(b,[F(x0+q.x0*k,yy+q.y0*k,o),F(x0+q.x1*k,yy+q.y0*k,o),F(x0+q.x1*k,yy+q.y1*k,o),F(x0+q.x0*k,yy+q.y1*k,o)],colour,
    (_,i)=>[[q.u0,q.v0],[q.u1,q.v0],[q.u1,q.v1],[q.u0,q.v1]][i]);
  return t.width*k;
}
