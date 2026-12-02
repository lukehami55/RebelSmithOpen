import {insidePolygon} from './geography.js';
import {spatialBins} from './spatial-bins.js';

const radius=.29;
const stepLength=.23;
const caches=new WeakMap();

function nearRing(x,z,ring) {
  let [ax,az]=ring.at(-1);
  for (const [bx,bz] of ring) {
    const dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
    if ((x-ax-dx*t)**2+(z-az-dz*t)**2<radius**2) return true;
    ax=bx;
    az=bz;
  }
  return false;
}

function roofHeight(contact,x,z) {
  const {facets,eaves}=contact;
  if (!facets) return eaves;
  let height=-Infinity;
  for (let i=0;i<facets.length;i+=9) {
    const [ax,ay,az,bx,by,bz,cx,cy,cz]=facets.subarray(i,i+9);
    const ux=bx-ax,uz=bz-az,vx=cx-ax,vz=cz-az;
    const det=ux*vz-vx*uz;
    if (Math.abs(det)<1e-6) continue;
    const u=((x-ax)*vz-(z-az)*vx)/det;
    const v=(ux*(z-az)-uz*(x-ax))/det;
    if (u>=-.0001 && v>=-.0001 && u+v<=1.0001) height=Math.max(height,ay+u*(by-ay)+v*(cy-ay));
  }
  return Number.isFinite(height)?height:eaves;
}

export function chunkContacts(buildings,trees,bounds,utilities=[]) {
  const contacts=spatialBins(bounds);
  for (const contact of buildings ?? []) contacts.add(contact,contact.footprint.box,radius);
  for (const body of utilities) {
    const {x,z,r}=body;
    contacts.add(body,[x-r,z-r,x+r,z+r],radius);
  }
  for (const group of trees?.children ?? []) for (const trunk of group.userData.trunkContacts ?? []) {
    const {x,z,r}=trunk;
    contacts.add(trunk,[x-r,z-r,x+r,z+r],radius);
  }
  return contacts;
}

function residentContacts(tile,refined) {
  if (!tile?.terrain || tile.terrainWithheld) return null;
  const buildings=refined && tile.refinedBuildings?.buildingContacts || tile.buildingContacts;
  const trees=refined && tile.refinedTrees || tile.baseTrees;
  const utilities=tile.utilityContacts;
  if (!buildings && !trees && !utilities) return null;
  const cache=caches.get(tile);
  if (cache?.buildings===buildings && cache?.trees===trees && cache?.utilities===utilities) return cache.index;
  const index=chunkContacts(buildings,trees,tile.terrain.bounds,utilities);
  caches.set(tile,{buildings,trees,utilities,index});
  return index;
}

export function flightContact(x,y,z,ground,tiles,refined) {
  const grade=ground(x,z);
  if (grade!=null && y-radius<grade) return 'terrain';
  for (const tile of tiles) for (const contact of residentContacts(tile,refined)?.at(x,z) ?? []) {
    if (y+radius<=contact.bottom || y-radius>=contact.top) continue;
    if (!contact.footprint) {
      if ((contact.x-x)**2+(contact.z-z)**2<(contact.r+radius)**2) return contact.kind ?? 'tree trunk';
      continue;
    }
    const shape=contact.footprint;
    // The roof uses the actual rendered facets. The footprint rings retain
    // courtyard openings and the base elevation preserves raised parts.
    if ((insidePolygon(x,z,shape) || nearRing(x,z,shape.outer) || shape.holes.some(ring=>nearRing(x,z,ring))) &&
      y-radius<roofHeight(contact,x,z)) return 'building';
  }
  return null;
}

// Short swept steps are derived from the collider radius. Axial retries allow
// the drone to slide along a wall and let it ascend clear of a roof overhang.
export function sweepDrone(position,motion,hit) {
  const steps=Math.ceil(Math.hypot(motion.x,motion.y,motion.z)/stepLength);
  if (!steps) return null;
  const dx=motion.x/steps,dy=motion.y/steps,dz=motion.z/steps;
  const initial=hit(position.x,position.y,position.z);
  let blocked=null,escaping=Boolean(initial);
  for (let i=0;i<steps;i++) {
    const {x,y,z}=position;
    const contact=hit(x+dx,y+dy,z+dz);
    if (!contact || escaping && contact===initial) {
      position.x+=dx;
      position.y+=dy;
      position.z+=dz;
      if (!contact) escaping=false;
      continue;
    }
    blocked=contact;
    if (dy && !hit(x,y+dy,z)) position.y+=dy;
    if (dx && !hit(x+dx,position.y,z)) position.x+=dx;
    if (dz && !hit(position.x,position.y,z+dz)) position.z+=dz;
    if (position.x===x && position.y===y && position.z===z) break;
  }
  return blocked;
}
