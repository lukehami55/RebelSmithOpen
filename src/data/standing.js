// What stands by itself in open water. The map has the round cells that ships are moored to, and that keep them off a lock's walls,
// as buildings, as piers or as both, and the long walls between a lock's chambers as buildings; built as either they are huts with a
// roof, or decks. They are works: gen/water/works.js.
import {insidePolygon,overlaps} from './geography.js';

const OPEN=6,WIDEST=12,ROUND=.72,THIN=.13,HOUSE=/house|cabin|hut|residential|hotel|church|restaurant|retail|kiosk|pavilion|gazebo|tower/;

/** The middle and radius of a round outline, or null. */
export function roundOf(outer) {
  if (outer.length<7) return null;
  let a=0,x=0,z=0;
  for (let i=0;i<outer.length;i++) {const [p,q]=outer[i],[r,s]=outer[(i+1)%outer.length],k=p*s-r*q;a+=k;x+=(p+r)*k;z+=(q+s)*k;}
  if (!a) return null;
  x/=3*a;z/=3*a;
  const reach=Math.max(...outer.map(p=>Math.hypot(p[0]-x,p[1]-z))),r=Math.sqrt(Math.abs(a)/2/Math.PI);
  return r*r>ROUND*reach*reach && reach<=WIDEST?{x,z,r}:null;
}

/** Is an outline a wall: many times longer than it is wide? */
export function thin({outer,area,box}) {
  const long=Math.hypot(box[2]-box[0],box[3]-box[1]);
  return long>14 && area<THIN*Math.PI*long*long/4 && area<long*18;
}

/** Takes such cells and walls out of the buildings, piers and landmarks of a tile's map, and adds them to its works. */
export function standInWater(out) {
  const water=out.water.filter(w=>w.outer),wet=(x,z)=>water.some(w=>x>=w.box[0] && x<=w.box[2] && z>=w.box[1] && z<=w.box[3] && insidePolygon(x,z,w));
  if (!water.length) return;
  const cells=[],walls=[],cellOf=f=>{
    if (!f.outer || f.name || HOUSE.test(f.kind) || f.minHeight>1 || f.height>6) return null;
    const c=roundOf(f.outer);
    if (!c) return null;
    const known=cells.find(k=>Math.hypot(k.x-c.x,k.z-c.z)<k.r*.6);
    if (known) return known;
    // Open water all round it, and nothing that leads to it or says somebody is at home.
    for (let i=0;i<12;i++) {const a=i*Math.PI/6;if (!wet(c.x+Math.cos(a)*(c.r+OPEN),c.z+Math.sin(a)*(c.r+OPEN))) return null;}
    if ([...(out.addresses ?? []),...(out.places ?? [])].some(p=>Math.hypot(p.x-c.x,p.z-c.z)<c.r+OPEN)) return null;
    const box=[c.x-c.r-1,c.z-c.r-1,c.x+c.r+1,c.z+c.r+1];
    if ((out.decks ?? []).some(d=>/^(pier|dock|boardwalk)$/.test(d.kind) && overlaps(d.box ?? box,box) && !roundOf(d.outer ?? []) && leads(d,c))) return null;
    const cell={id:`cell:${f.id}`,kind:'cell',...c,box};
    cells.push(cell);
    return cell;
  },wallOf=f=>{
    if (!f.outer || !(f.area>0) || f.minHeight>1 || f.height>6 || !thin(f) || HOUSE.test(f.kind) || f.name && !/\b(lock|wall|dam|weir|jetty|mole)\b/i.test(f.name)) return false;
    if (walls.some(w=>w.id===`wall:${f.id}`)) return true;
    if (!f.outer.every(p=>[[OPEN,0],[-OPEN,0],[0,OPEN],[0,-OPEN]].every(([i,j])=>wet(p[0]+i,p[1]+j)))) return false;
    walls.push({id:`wall:${f.id}`,kind:'wall',outer:f.outer,holes:f.holes ?? [],box:f.box});
    return true;
  };
  for (const key of ['nearBuildings','buildings']) out[key]=out[key]?.filter(f=>!cellOf(f) && !wallOf(f));
  for (const key of ['decks','landmarks']) out[key]=out[key]?.filter(f=>f.kind!=='pier' || !cellOf(f));
  if (!cells.length && !walls.length) return;
  out.built=out.built?.filter(b=>!cells.some(c=>Math.hypot((b.box[0]+b.box[2])/2-c.x,(b.box[1]+b.box[3])/2-c.z)<c.r*.6) && !walls.some(w=>w.id===`wall:${b.id}`));
  out.works.push(...cells,...walls);
}

function leads(d,{x,z,r}) {
  const line=d.points ?? [...d.outer,d.outer[0]],near=r+1.5+(d.points?(d.width ?? 1.5)/2:0);
  for (let i=1;i<line.length;i++) {
    const [ax,az]=line[i-1],dx=line[i][0]-ax,dz=line[i][1]-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
    if (Math.hypot(x-ax-dx*t,z-az-dz*t)<near) return true;
  }
  return Boolean(d.outer) && insidePolygon(x,z,{outer:d.outer,holes:d.holes ?? []});
}
