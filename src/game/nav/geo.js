// Distance and direction between places, and how they are said. Pure.
const R=6371008,rad=Math.PI/180;
/** Metres between two {lat,lon}. */
export function metres(a,b) {
  const p=Math.sin((b.lat-a.lat)*rad/2),q=Math.sin((b.lon-a.lon)*rad/2);
  return 2*R*Math.asin(Math.min(1,Math.sqrt(p*p+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*q*q)));
}
/** Compass bearing in degrees from a to b. */
export function bearingTo(a,b) {
  const l=(b.lon-a.lon)*rad,y=Math.sin(l)*Math.cos(b.lat*rad),x=Math.cos(a.lat*rad)*Math.sin(b.lat*rad)-Math.sin(a.lat*rad)*Math.cos(b.lat*rad)*Math.cos(l);
  return (Math.atan2(y,x)/rad+360)%360;
}
const DIRS=['N','NE','E','SE','S','SW','W','NW'];
export const compass=deg=>DIRS[Math.round((((deg%360)+360)%360)/45)%8];
/** A round distance spanning at most 42% of the minimap. Scale is CSS px/m. */
export function mapScale(scale,width,units) {
  const feet=units==='imperial',perUnit=scale*(feet?.3048:1);
  const limit=width*.42/perUnit,base=10**Math.floor(Math.log10(limit));
  const value=base*(limit>=5*base?5:limit>=2*base?2:1);
  return {width:Math.round(value*perUnit),label:value+(feet?' ft':' m')};
}

/** 350 ft, 0.4 mi, 12 mi, 1,240 mi. */
export function say(m,units='imperial') {
  if (units!=='imperial') return m<950?`${Math.max(5,Math.round(m/10)*10)} m`:m<9950?`${(m/1000).toFixed(1)} km`:`${Math.round(m/1000).toLocaleString('en-US')} km`;
  const mi=m/1609.344;
  if (mi<.19) return `${Math.max(10,Math.round(m*3.28084/(m<60?10:50))*(m<60?10:50))} ft`;
  return mi<9.95?`${mi.toFixed(1)} mi`:`${Math.round(mi).toLocaleString('en-US')} mi`;
}
