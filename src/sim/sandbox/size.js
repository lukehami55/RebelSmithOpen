// How big a thing is to a disc, what a disc of a size can break, and what breaking it is worth. Pure.
// One rule for every kit and every place: a thing's box and its matter give a size in metres, and a disc breaks what is
// no larger than its limit. Nothing here knows a site, and no kind is listed that its box and matter already explain.
import {MATTER,pieceRule} from '../../world/matter.js';
import {cropForms} from '../../gen/vegetation/crop-forms.js';

/** Diameter (m) of an ordinary disc, and the largest there is. */
export const START=.27,MOST=170;
const REACH=1.75,GAIN=.2,KEEN=2.4,TINY=.16;
// How much larger a thing counts for what it is made of.
const FIRM={leaf:.6,cloth:.5,net:.6,glass:.6,plastic:.8,rubber:.8,sheet:.95,wood:1,steel:1.35,concrete:1.5,brick:1.5,stone:1.7};
const SHELL={wood:.9,metal:.85,brick:1.1,glass:1.05,concrete:1.25};
const CROPS=new Set(Object.keys(cropForms()));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

const bulk=(w,d,h)=>{w=Math.max(.03,w);d=Math.max(.03,d);h=Math.max(.03,h);return .55*Math.cbrt(w*d*h)+.1*Math.max(w,d,h);};
/** A loose piece or a body {w,d,h} in metres: its size, its matter, and whether it gives way at all. */
export function pieceSize(kind,material,{w,d,h}) {
  const rule=pieceRule(kind,material,{w,d,h}),heavy=rule.act==='break' && rule.hp>=130?1.7:rule.wires?1.5:rule.dark || rule.jet?1.2:1;
  return {need:bulk(w,d,h)*(FIRM[rule.matter] ?? 1)*heavy,matter:rule.matter,fixed:rule.act==='none'};
}
export const stoneSize=width=>({need:bulk(width,width*.8,width*.7)*FIRM.stone*.95,matter:'stone'});
export const brushSize=width=>({need:bulk(width,width,width*.8)*FIRM.leaf,matter:'leaf'});
/** A low plant: height and radius. Stones lie among them; a bed of a crop is only as firm as its stems. */
export function plantSize(name,height,radius) {
  const matter=/rock|stone/.test(name)?'stone':'leaf';
  const wide=!CROPS.has(name)?radius*2:Math.min(radius*2,.6);
  return {need:bulk(wide,wide,height)*FIRM[matter]*(matter==='stone'?.7:1),matter};
}
export const treeSize=(height,trunk)=>({need:.35+.135*height+4.2*trunk,matter:'wood'});
export const carSize=({length,width,height})=>({need:bulk(length,width,height)*1.3,matter:'sheet'});
export const buildingSize=({area,height,material})=>({need:1.35*Math.cbrt(Math.max(1,area)*Math.max(2,height))*(SHELL[material] ?? 1),matter:material==='metal'?'sheet':material in MATTER?material:'concrete'});

/** The largest thing a disc this wide breaks. */
export const limitOf=width=>width*REACH;
/** Width that breaks a thing this large. */
export const widthFor=need=>need/REACH;
/** Share of its width a disc gains by breaking a thing: most at its limit, nothing for what has become tiny. */
export function gainOf(need,limit) {
  const q=need/limit;
  return q>1 || q<TINY?0:GAIN*q**KEEN;
}
export const grown=(width,need)=>Math.min(MOST,width*(1+gainOf(need,limitOf(width))));
/** Share of its speed a disc keeps after breaking a thing: breaking takes work, the more the nearer the thing is to its limit. */
export const keptOf=(need,limit)=>1-.3*clamp(need/limit,0,1)**1.5;
/** How much of its limit a disc meets a thing with at this speed (m/s): all of it at half an ordinary throw's pace or more, at its
 *  scale, falling as the root of the speed below that: a frisbee coming down to land meets things with about four fifths, a light
 *  touch breaks only what is far smaller than it. */
export const forceOf=(speed,pace)=>Math.sqrt(clamp(speed/(8*pace),0,1));

/** Power widths of an ordinary disc: every projectile starts with a disc's. */
export const scaleOf=width=>width/START;
// How each goes out and grows. grow: how fast its own size follows its power (a golf ball has the furthest to catch up);
// climb, spin: the share of a shot's climb and backspin it keeps; hand: of the height it was let go at; reach: metres an
// ordinary one carries, about.
// Each goes out at the angle it was really thrown, struck or kicked, with its backspin; a thrown one leaves the hand lower,
// because what is small enough to break stands low.
const FORMS={
  frisbee:{grow:1,climb:1,spin:0,hand:.5,reach:32},
  football:{grow:1,climb:1,spin:0,hand:.7,reach:40},
  soccer:{grow:1.02,climb:1,spin:0,hand:1,reach:45},
  golf:{grow:1.36,climb:1,spin:1,hand:1,reach:120},
};
export const formOf=id=>FORMS[id] ?? FORMS.frisbee;
/** Size of the body against an ordinary one of its kind. */
export const sizeOf=(width,id='frisbee')=>scaleOf(width)**formOf(id).grow;
// A grown one is the same thing g times larger under the same gravity and air, as a giant would throw it: let go g times
// higher, out g^1/2 times faster, g^3 times the mass behind g^2 times the face, so it flies the very line of the ordinary
// throw at g times its size (Froude scaling: drag, lift, bounce and roll all keep their share). Its own time runs g^1/2
// slower; the player sees it g^1/3 faster than that, so a throw a house wide takes about twice as long as one from the
// hand, not ten times: huge and heavy, never slow motion.
const WARP=1/3;
/** Speed against an ordinary one: g^1/2. */
export const paceOf=(width,id='frisbee')=>Math.sqrt(sizeOf(width,id));
/** The body ball.js plays with, at a power width. base: the ordinary one. */
export function shape(disc,base,width) {
  const k=scaleOf(width),g=sizeOf(width,base.id),pace=Math.sqrt(g);
  disc.diameter=width;disc.level=Math.log2(k);disc.pace=pace;disc.grown=g;
  disc.width=(base.width ?? base.radius)*g;disc.radius=base.radius*g;
  // Held height in metres above where the projectile lies, independent of its size.
  disc.hover=base.ground?0:1;
  if (base.length) disc.length=base.length*g;
  disc.mass=base.mass*g**3;disc.area=base.area*g*g;
  // Its own clock: ball.js steps it in like strides at every size, and the player watches it this much faster.
  disc.step=pace/240;disc.warp=g**WARP;
  // Sliding, a heavy one presses into the ground (its weight over its face grows with its size) and is held back the more: a
  // house-wide one ploughs to a stop at about 1.3 g, in four or five of its widths on open ground.
  disc.plough=1+.4*Math.log2(Math.max(1,g));
  return disc;
}
/** What a thing weighs, about, in kg, for what is heavy enough to take a disc's way when it is broken through (a house, a car, a
 *  tree); 0 for the rest. Floor area by floors by what a built floor weighs; a tree by its height. */
export function massOf(e) {
  if (e.type==='building' && e.b) return Math.max(10,e.b.area ?? 0)*Math.max(1,e.b.floors ?? 1)*({wood:350,brick:600,concrete:800,metal:300}[e.b.material] ?? 600);
  if (e.type==='car') return 1500;
  if (e.type==='tree') return 600*Math.max(.3,(e.tall ?? 8)/10)**2.5;
  return 0;
}
/** Share of a broken thing's mass the disc carries with it through the blow (the rest stays behind, in pieces): a house half, a
 *  car more, a tree that snaps little. */
export const COUPLED={building:.5,car:.6,tree:.3};
/** A disc of mass M at velocity (vx,vz) breaks through a thing of mass m whose middle lies along (nx,nz) from it: the share of its
 *  speed along that line that is left (momentum shared with what it carries along), and none across it. Pure. */
export function through(M,m,coupled,vx,vz,nx,nz) {
  const l=Math.hypot(nx,nz);
  if (!m || l<1e-6) return {vx,vz};
  nx/=l;nz/=l;
  const vn=vx*nx+vz*nz;
  if (vn<=0) return {vx,vz};
  const lost=vn*(1-M/(M+coupled*m));
  return {vx:vx-lost*nx,vz:vz-lost*nz};
}
/** Height over the ground at which one let go at h by a player goes out, as high against its size as from the hand. */
export const releaseOf=(width,h,id='frisbee')=>Math.max(.12,h*formOf(id).hand)*sizeOf(width,id);

/** A width as a player reads it. */
export function widthText(m) {
  const inches=m/.0254;
  if (inches<35.5) return `${inches<20?inches.toFixed(1):Math.round(inches)} in`;
  const feet=inches/12;
  return `${feet<9.95?feet.toFixed(1):Math.round(feet)} ft`;
}
